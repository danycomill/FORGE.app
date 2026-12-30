package com.forgeapp.live

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class LiveAction : Record {
  @Field val id: String = ""
  @Field val label: String = ""
}

class LiveContent : Record {
  @Field val title: String = ""
  @Field val text: String? = null
  /** Milisegundos desde 1970. */
  @Field val clock: Double = 0.0
  /** El reloj baja hasta `clock` y ahí la notificación se va sola; si no, sube desde `clock`. */
  @Field val countDown: Boolean = false
  @Field val url: String = ""
  @Field val actions: List<LiveAction> = emptyList()
}

/**
 * El entreno en curso, en una notificación fija. El reloj lo mueve el sistema: la app no tiene que
 * despertarse. En Android 16 puede subir a la barra de estado; antes, es una notificación normal.
 */
class ForgeLiveModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  // shortcut: los botones solo responden con la app viva, también en segundo plano. Si el sistema la
  // cerró no hacen nada; tocar la notificación sí la abre. Si pasa seguido, usar un servicio.
  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      intent.getStringExtra(EXTRA_ID)?.let { sendEvent(EVENT, mapOf("id" to it)) }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("ForgeLive")

    Events(EVENT)

    OnCreate {
      ContextCompat.registerReceiver(
        context,
        receiver,
        IntentFilter(actionName()),
        ContextCompat.RECEIVER_NOT_EXPORTED
      )
    }

    OnDestroy {
      // El contexto puede haberse ido antes: entonces ya no hay nada que soltar.
      runCatching { appContext.reactContext?.unregisterReceiver(receiver) }
    }

    /** `false` si la persona no permite las notificaciones. */
    Function("show") { content: LiveContent -> show(content) }

    Function("hide") {
      NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    }
  }

  @SuppressLint("MissingPermission")
  private fun show(content: LiveContent): Boolean {
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) return false

    // Baja: acompaña en silencio. El fin del descanso suena por su propio canal.
    manager.createNotificationChannel(
      NotificationChannelCompat.Builder(CHANNEL_ID, NotificationManagerCompat.IMPORTANCE_LOW)
        .setName("Entreno en curso")
        .setShowBadge(false)
        .build()
    )

    val clock = content.clock.toLong()
    val builder = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(smallIcon())
      .setColor(FIRE)
      .setContentTitle(content.title)
      .setContentText(content.text)
      .setContentIntent(open(content.url))
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(true)
      .setWhen(clock)
      .setUsesChronometer(true)
      .setChronometerCountDown(content.countDown)
      .setRequestPromotedOngoing(true)

    if (content.countDown) {
      val left = clock - System.currentTimeMillis()
      if (left <= 0) {
        manager.cancel(NOTIFICATION_ID)
        return true
      }
      builder.setTimeoutAfter(left)
    }
    content.actions.forEachIndexed { index, action ->
      builder.addAction(0, action.label, press(index, action.id))
    }
    manager.notify(NOTIFICATION_ID, builder.build())
    return true
  }

  /** El mismo ícono blanco de los demás avisos, que genera expo-notifications. */
  @SuppressLint("DiscouragedApi")
  private fun smallIcon(): Int {
    val icon = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (icon != 0) icon else context.applicationInfo.icon
  }

  private fun open(url: String): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    return PendingIntent.getActivity(context, 0, intent, FLAGS)
  }

  private fun press(index: Int, id: String): PendingIntent {
    val intent = Intent(actionName()).setPackage(context.packageName).putExtra(EXTRA_ID, id)
    return PendingIntent.getBroadcast(context, index + 1, intent, FLAGS)
  }

  private fun actionName() = "${context.packageName}.LIVE_ACTION"

  private companion object {
    const val EVENT = "onAction"
    const val EXTRA_ID = "id"
    const val CHANNEL_ID = "en-vivo"
    const val NOTIFICATION_ID = 7341
    const val FIRE = 0xFFFF4D1A.toInt()
    const val FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
  }
}
