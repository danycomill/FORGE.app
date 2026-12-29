// La tarea que graba las carreras se registra antes que las pantallas: Android puede despertar la app
// solo para pasarle la ubicación, sin abrir ninguna.
import './src/lib/run-tracking';
import 'expo-router/entry';
