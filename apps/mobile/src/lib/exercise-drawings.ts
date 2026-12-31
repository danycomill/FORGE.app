import type { ImageRequireSource } from 'react-native';
import type { AthleteSex } from './athlete';
import malePressBanca from '../../assets/athletes/male-press-banca.webp';
import malePressBancaCerrado from '../../assets/athletes/male-press-banca-cerrado.webp';
import malePressBancaInclinado from '../../assets/athletes/male-press-banca-inclinado.webp';
import malePressBancaDeclinado from '../../assets/athletes/male-press-banca-declinado.webp';
import malePressMancuernas from '../../assets/athletes/male-press-mancuernas.webp';
import malePressInclinadoMancuernas from '../../assets/athletes/male-press-inclinado-mancuernas.webp';
import maleAperturasMancuernas from '../../assets/athletes/male-aperturas-mancuernas.webp';
import maleCrucePoleas from '../../assets/athletes/male-cruce-poleas.webp';
import malePressPechoMaquina from '../../assets/athletes/male-press-pecho-maquina.webp';
import malePecDeck from '../../assets/athletes/male-pec-deck.webp';
import maleFlexiones from '../../assets/athletes/male-flexiones.webp';
import maleFlexionesDiamante from '../../assets/athletes/male-flexiones-diamante.webp';
import maleFondosParalelas from '../../assets/athletes/male-fondos-paralelas.webp';
import malePressMilitar from '../../assets/athletes/male-press-militar.webp';
import malePesoMuerto from '../../assets/athletes/male-peso-muerto.webp';
import malePesoMuertoRack from '../../assets/athletes/male-peso-muerto-rack.webp';
import malePesoMuertoRumano from '../../assets/athletes/male-peso-muerto-rumano.webp';
import maleRemoBarra from '../../assets/athletes/male-remo-barra.webp';
import maleRemoT from '../../assets/athletes/male-remo-t.webp';
import maleRemoMancuerna from '../../assets/athletes/male-remo-mancuerna.webp';
import maleRemoPoleaBaja from '../../assets/athletes/male-remo-polea-baja.webp';
import maleRemoMaquina from '../../assets/athletes/male-remo-maquina.webp';
import maleJalonPecho from '../../assets/athletes/male-jalon-pecho.webp';
import maleJalonAgarreCerrado from '../../assets/athletes/male-jalon-agarre-cerrado.webp';
import malePulloverPolea from '../../assets/athletes/male-pullover-polea.webp';
import maleDominadas from '../../assets/athletes/male-dominadas.webp';
import maleDominadasSupinas from '../../assets/athletes/male-dominadas-supinas.webp';
import maleColgarseBarra from '../../assets/athletes/male-colgarse-barra.webp';
import maleRemoInvertido from '../../assets/athletes/male-remo-invertido.webp';
import maleHiperextensiones from '../../assets/athletes/male-hiperextensiones.webp';
import malePressHombrosMancuernas from '../../assets/athletes/male-press-hombros-mancuernas.webp';
import malePressArnold from '../../assets/athletes/male-press-arnold.webp';
import malePressHombrosMaquina from '../../assets/athletes/male-press-hombros-maquina.webp';
import maleElevacionesLaterales from '../../assets/athletes/male-elevaciones-laterales.webp';
import maleElevacionesLateralesPolea from '../../assets/athletes/male-elevaciones-laterales-polea.webp';
import maleElevacionesFrontales from '../../assets/athletes/male-elevaciones-frontales.webp';
import malePajaros from '../../assets/athletes/male-pajaros.webp';
import maleFacePull from '../../assets/athletes/male-face-pull.webp';
import maleRemoAlMenton from '../../assets/athletes/male-remo-al-menton.webp';
import maleEncogimientos from '../../assets/athletes/male-encogimientos.webp';
import maleCurlBarra from '../../assets/athletes/male-curl-barra.webp';
import maleCurlBarraZ from '../../assets/athletes/male-curl-barra-z.webp';
import maleCurlMancuernas from '../../assets/athletes/male-curl-mancuernas.webp';
import maleCurlMartillo from '../../assets/athletes/male-curl-martillo.webp';
import maleCurlPolea from '../../assets/athletes/male-curl-polea.webp';
import maleCurlPredicador from '../../assets/athletes/male-curl-predicador.webp';
import maleCurlConcentrado from '../../assets/athletes/male-curl-concentrado.webp';
import malePressFrances from '../../assets/athletes/male-press-frances.webp';
import maleExtensionTricepsPolea from '../../assets/athletes/male-extension-triceps-polea.webp';
import maleExtensionTricepsCuerda from '../../assets/athletes/male-extension-triceps-cuerda.webp';
import maleExtensionTricepsMancuerna from '../../assets/athletes/male-extension-triceps-mancuerna.webp';
import malePatadaTriceps from '../../assets/athletes/male-patada-triceps.webp';
import maleFondosBanco from '../../assets/athletes/male-fondos-banco.webp';
import maleCurlMuneca from '../../assets/athletes/male-curl-muneca.webp';
import malePlancha from '../../assets/athletes/male-plancha.webp';
import malePlanchaLateral from '../../assets/athletes/male-plancha-lateral.webp';
import maleAbdominales from '../../assets/athletes/male-abdominales.webp';
import maleCrunchBicicleta from '../../assets/athletes/male-crunch-bicicleta.webp';
import maleElevacionPiernas from '../../assets/athletes/male-elevacion-piernas.webp';
import maleCrunchPolea from '../../assets/athletes/male-crunch-polea.webp';
import maleRuedaAbdominal from '../../assets/athletes/male-rueda-abdominal.webp';
import maleRussianTwist from '../../assets/athletes/male-russian-twist.webp';
import maleMountainClimbers from '../../assets/athletes/male-mountain-climbers.webp';
import maleSentadilla from '../../assets/athletes/male-sentadilla.webp';
import maleSentadillaFrontal from '../../assets/athletes/male-sentadilla-frontal.webp';
import maleSentadillaGoblet from '../../assets/athletes/male-sentadilla-goblet.webp';
import maleSentadillas from '../../assets/athletes/male-sentadillas.webp';
import maleSentadillaSalto from '../../assets/athletes/male-sentadilla-salto.webp';
import maleSentadillaBulgara from '../../assets/athletes/male-sentadilla-bulgara.webp';
import maleZancadas from '../../assets/athletes/male-zancadas.webp';
import malePrensa from '../../assets/athletes/male-prensa.webp';
import maleSentadillaHack from '../../assets/athletes/male-sentadilla-hack.webp';
import maleExtensionCuadriceps from '../../assets/athletes/male-extension-cuadriceps.webp';
import maleCurlFemoralSentado from '../../assets/athletes/male-curl-femoral-sentado.webp';
import maleCurlFemoralTumbado from '../../assets/athletes/male-curl-femoral-tumbado.webp';
import maleHipThrust from '../../assets/athletes/male-hip-thrust.webp';
import malePuenteGluteo from '../../assets/athletes/male-puente-gluteo.webp';
import malePatadaGluteoPolea from '../../assets/athletes/male-patada-gluteo-polea.webp';
import maleElevacionGemelosPie from '../../assets/athletes/male-elevacion-gemelos-pie.webp';
import maleElevacionGemelosSentado from '../../assets/athletes/male-elevacion-gemelos-sentado.webp';
import maleKettlebellSwing from '../../assets/athletes/male-kettlebell-swing.webp';
import maleClean from '../../assets/athletes/male-clean.webp';
import maleThruster from '../../assets/athletes/male-thruster.webp';
import maleBurpees from '../../assets/athletes/male-burpees.webp';
import maleCinta from '../../assets/athletes/male-cinta.webp';
import maleEliptica from '../../assets/athletes/male-eliptica.webp';
import maleBicicletaFija from '../../assets/athletes/male-bicicleta-fija.webp';
import maleRemoErgometro from '../../assets/athletes/male-remo-ergometro.webp';
import maleSaltarSoga from '../../assets/athletes/male-saltar-soga.webp';
import maleAbductoresMaquina from '../../assets/athletes/male-abductores-maquina.webp';
import maleCorriendo from '../../assets/athletes/male-corriendo.webp';
import femalePressBanca from '../../assets/athletes/female-press-banca.webp';
import femalePressBancaCerrado from '../../assets/athletes/female-press-banca-cerrado.webp';
import femalePressBancaInclinado from '../../assets/athletes/female-press-banca-inclinado.webp';
import femalePressBancaDeclinado from '../../assets/athletes/female-press-banca-declinado.webp';
import femalePressMancuernas from '../../assets/athletes/female-press-mancuernas.webp';
import femalePressInclinadoMancuernas from '../../assets/athletes/female-press-inclinado-mancuernas.webp';
import femaleAperturasMancuernas from '../../assets/athletes/female-aperturas-mancuernas.webp';
import femaleCrucePoleas from '../../assets/athletes/female-cruce-poleas.webp';
import femalePressPechoMaquina from '../../assets/athletes/female-press-pecho-maquina.webp';
import femalePecDeck from '../../assets/athletes/female-pec-deck.webp';
import femaleFlexiones from '../../assets/athletes/female-flexiones.webp';
import femaleFlexionesDiamante from '../../assets/athletes/female-flexiones-diamante.webp';
import femaleFondosParalelas from '../../assets/athletes/female-fondos-paralelas.webp';
import femalePressMilitar from '../../assets/athletes/female-press-militar.webp';
import femalePesoMuerto from '../../assets/athletes/female-peso-muerto.webp';
import femalePesoMuertoRack from '../../assets/athletes/female-peso-muerto-rack.webp';
import femalePesoMuertoRumano from '../../assets/athletes/female-peso-muerto-rumano.webp';
import femaleRemoBarra from '../../assets/athletes/female-remo-barra.webp';
import femaleRemoT from '../../assets/athletes/female-remo-t.webp';
import femaleRemoMancuerna from '../../assets/athletes/female-remo-mancuerna.webp';
import femaleRemoPoleaBaja from '../../assets/athletes/female-remo-polea-baja.webp';
import femaleRemoMaquina from '../../assets/athletes/female-remo-maquina.webp';
import femaleJalonPecho from '../../assets/athletes/female-jalon-pecho.webp';
import femaleJalonAgarreCerrado from '../../assets/athletes/female-jalon-agarre-cerrado.webp';
import femalePulloverPolea from '../../assets/athletes/female-pullover-polea.webp';
import femaleDominadas from '../../assets/athletes/female-dominadas.webp';
import femaleDominadasSupinas from '../../assets/athletes/female-dominadas-supinas.webp';
import femaleColgarseBarra from '../../assets/athletes/female-colgarse-barra.webp';
import femaleRemoInvertido from '../../assets/athletes/female-remo-invertido.webp';
import femaleHiperextensiones from '../../assets/athletes/female-hiperextensiones.webp';
import femalePressHombrosMancuernas from '../../assets/athletes/female-press-hombros-mancuernas.webp';
import femalePressArnold from '../../assets/athletes/female-press-arnold.webp';
import femalePressHombrosMaquina from '../../assets/athletes/female-press-hombros-maquina.webp';
import femaleElevacionesLaterales from '../../assets/athletes/female-elevaciones-laterales.webp';
import femaleElevacionesLateralesPolea from '../../assets/athletes/female-elevaciones-laterales-polea.webp';
import femaleElevacionesFrontales from '../../assets/athletes/female-elevaciones-frontales.webp';
import femalePajaros from '../../assets/athletes/female-pajaros.webp';
import femaleFacePull from '../../assets/athletes/female-face-pull.webp';
import femaleRemoAlMenton from '../../assets/athletes/female-remo-al-menton.webp';
import femaleEncogimientos from '../../assets/athletes/female-encogimientos.webp';
import femaleCurlBarra from '../../assets/athletes/female-curl-barra.webp';
import femaleCurlBarraZ from '../../assets/athletes/female-curl-barra-z.webp';
import femaleCurlMancuernas from '../../assets/athletes/female-curl-mancuernas.webp';
import femaleCurlMartillo from '../../assets/athletes/female-curl-martillo.webp';
import femaleCurlPolea from '../../assets/athletes/female-curl-polea.webp';
import femaleCurlPredicador from '../../assets/athletes/female-curl-predicador.webp';
import femaleCurlConcentrado from '../../assets/athletes/female-curl-concentrado.webp';
import femalePressFrances from '../../assets/athletes/female-press-frances.webp';
import femaleExtensionTricepsPolea from '../../assets/athletes/female-extension-triceps-polea.webp';
import femaleExtensionTricepsCuerda from '../../assets/athletes/female-extension-triceps-cuerda.webp';
import femaleExtensionTricepsMancuerna from '../../assets/athletes/female-extension-triceps-mancuerna.webp';
import femalePatadaTriceps from '../../assets/athletes/female-patada-triceps.webp';
import femaleFondosBanco from '../../assets/athletes/female-fondos-banco.webp';
import femaleCurlMuneca from '../../assets/athletes/female-curl-muneca.webp';
import femalePlancha from '../../assets/athletes/female-plancha.webp';
import femalePlanchaLateral from '../../assets/athletes/female-plancha-lateral.webp';
import femaleAbdominales from '../../assets/athletes/female-abdominales.webp';
import femaleCrunchBicicleta from '../../assets/athletes/female-crunch-bicicleta.webp';
import femaleElevacionPiernas from '../../assets/athletes/female-elevacion-piernas.webp';
import femaleCrunchPolea from '../../assets/athletes/female-crunch-polea.webp';
import femaleRuedaAbdominal from '../../assets/athletes/female-rueda-abdominal.webp';
import femaleRussianTwist from '../../assets/athletes/female-russian-twist.webp';
import femaleMountainClimbers from '../../assets/athletes/female-mountain-climbers.webp';
import femaleSentadilla from '../../assets/athletes/female-sentadilla.webp';
import femaleSentadillaFrontal from '../../assets/athletes/female-sentadilla-frontal.webp';
import femaleSentadillaGoblet from '../../assets/athletes/female-sentadilla-goblet.webp';
import femaleSentadillas from '../../assets/athletes/female-sentadillas.webp';
import femaleSentadillaSalto from '../../assets/athletes/female-sentadilla-salto.webp';
import femaleSentadillaBulgara from '../../assets/athletes/female-sentadilla-bulgara.webp';
import femaleZancadas from '../../assets/athletes/female-zancadas.webp';
import femalePrensa from '../../assets/athletes/female-prensa.webp';
import femaleSentadillaHack from '../../assets/athletes/female-sentadilla-hack.webp';
import femaleExtensionCuadriceps from '../../assets/athletes/female-extension-cuadriceps.webp';
import femaleCurlFemoralSentado from '../../assets/athletes/female-curl-femoral-sentado.webp';
import femaleCurlFemoralTumbado from '../../assets/athletes/female-curl-femoral-tumbado.webp';
import femaleHipThrust from '../../assets/athletes/female-hip-thrust.webp';
import femalePuenteGluteo from '../../assets/athletes/female-puente-gluteo.webp';
import femalePatadaGluteoPolea from '../../assets/athletes/female-patada-gluteo-polea.webp';
import femaleElevacionGemelosPie from '../../assets/athletes/female-elevacion-gemelos-pie.webp';
import femaleElevacionGemelosSentado from '../../assets/athletes/female-elevacion-gemelos-sentado.webp';
import femaleKettlebellSwing from '../../assets/athletes/female-kettlebell-swing.webp';
import femaleClean from '../../assets/athletes/female-clean.webp';
import femaleThruster from '../../assets/athletes/female-thruster.webp';
import femaleBurpees from '../../assets/athletes/female-burpees.webp';
import femaleCinta from '../../assets/athletes/female-cinta.webp';
import femaleEliptica from '../../assets/athletes/female-eliptica.webp';
import femaleBicicletaFija from '../../assets/athletes/female-bicicleta-fija.webp';
import femaleRemoErgometro from '../../assets/athletes/female-remo-ergometro.webp';
import femaleSaltarSoga from '../../assets/athletes/female-saltar-soga.webp';
import femaleAbductoresMaquina from '../../assets/athletes/female-abductores-maquina.webp';
import femaleCorriendo from '../../assets/athletes/female-corriendo.webp';

export type ExerciseDrawing = Record<AthleteSex, ImageRequireSource> & {
  columns: number;
  rows: number;
  cycle?: boolean;
};
export const exerciseDrawings: Record<string, ExerciseDrawing> = {
  'press-banca': { columns: 2, rows: 1, male: malePressBanca, female: femalePressBanca },
  'press-banca-inclinado': {
    columns: 2,
    rows: 1,
    male: malePressBancaInclinado,
    female: femalePressBancaInclinado,
  },
  'press-banca-declinado': {
    columns: 2,
    rows: 1,
    male: malePressBancaDeclinado,
    female: femalePressBancaDeclinado,
  },
  'press-mancuernas': {
    columns: 2,
    rows: 1,
    male: malePressMancuernas,
    female: femalePressMancuernas,
  },
  'press-inclinado-mancuernas': {
    columns: 2,
    rows: 1,
    male: malePressInclinadoMancuernas,
    female: femalePressInclinadoMancuernas,
  },
  'aperturas-mancuernas': {
    columns: 2,
    rows: 1,
    male: maleAperturasMancuernas,
    female: femaleAperturasMancuernas,
  },
  'cruce-poleas': { columns: 2, rows: 1, male: maleCrucePoleas, female: femaleCrucePoleas },
  'press-pecho-maquina': {
    columns: 2,
    rows: 1,
    male: malePressPechoMaquina,
    female: femalePressPechoMaquina,
  },
  'pec-deck': { columns: 2, rows: 1, male: malePecDeck, female: femalePecDeck },
  flexiones: { columns: 2, rows: 1, male: maleFlexiones, female: femaleFlexiones },
  'flexiones-diamante': {
    columns: 2,
    rows: 1,
    male: maleFlexionesDiamante,
    female: femaleFlexionesDiamante,
  },
  'fondos-paralelas': {
    columns: 2,
    rows: 1,
    male: maleFondosParalelas,
    female: femaleFondosParalelas,
  },
  'peso-muerto': { columns: 2, rows: 1, male: malePesoMuerto, female: femalePesoMuerto },
  'remo-barra': { columns: 2, rows: 1, male: maleRemoBarra, female: femaleRemoBarra },
  'remo-mancuerna': { columns: 2, rows: 1, male: maleRemoMancuerna, female: femaleRemoMancuerna },
  'remo-polea-baja': { columns: 2, rows: 1, male: maleRemoPoleaBaja, female: femaleRemoPoleaBaja },
  'remo-maquina': { columns: 2, rows: 1, male: maleRemoMaquina, female: femaleRemoMaquina },
  'jalon-pecho': { columns: 2, rows: 1, male: maleJalonPecho, female: femaleJalonPecho },
  'jalon-agarre-cerrado': {
    columns: 2,
    rows: 1,
    male: maleJalonAgarreCerrado,
    female: femaleJalonAgarreCerrado,
  },
  'pullover-polea': { columns: 2, rows: 1, male: malePulloverPolea, female: femalePulloverPolea },
  'remo-t': { columns: 2, rows: 1, male: maleRemoT, female: femaleRemoT },
  'peso-muerto-rack': {
    columns: 2,
    rows: 1,
    male: malePesoMuertoRack,
    female: femalePesoMuertoRack,
  },
  dominadas: { columns: 2, rows: 1, male: maleDominadas, female: femaleDominadas },
  'dominadas-supinas': {
    columns: 2,
    rows: 1,
    male: maleDominadasSupinas,
    female: femaleDominadasSupinas,
  },
  'remo-invertido': { columns: 2, rows: 1, male: maleRemoInvertido, female: femaleRemoInvertido },
  hiperextensiones: {
    columns: 2,
    rows: 1,
    male: maleHiperextensiones,
    female: femaleHiperextensiones,
  },
  'press-militar': { columns: 2, rows: 1, male: malePressMilitar, female: femalePressMilitar },
  'press-hombros-mancuernas': {
    columns: 2,
    rows: 1,
    male: malePressHombrosMancuernas,
    female: femalePressHombrosMancuernas,
  },
  'press-arnold': { columns: 2, rows: 1, male: malePressArnold, female: femalePressArnold },
  'elevaciones-laterales': {
    columns: 2,
    rows: 1,
    male: maleElevacionesLaterales,
    female: femaleElevacionesLaterales,
  },
  'elevaciones-laterales-polea': {
    columns: 2,
    rows: 1,
    male: maleElevacionesLateralesPolea,
    female: femaleElevacionesLateralesPolea,
  },
  'elevaciones-frontales': {
    columns: 2,
    rows: 1,
    male: maleElevacionesFrontales,
    female: femaleElevacionesFrontales,
  },
  pajaros: { columns: 2, rows: 1, male: malePajaros, female: femalePajaros },
  'face-pull': { columns: 2, rows: 1, male: maleFacePull, female: femaleFacePull },
  'remo-al-menton': { columns: 2, rows: 1, male: maleRemoAlMenton, female: femaleRemoAlMenton },
  'press-hombros-maquina': {
    columns: 2,
    rows: 1,
    male: malePressHombrosMaquina,
    female: femalePressHombrosMaquina,
  },
  encogimientos: { columns: 2, rows: 1, male: maleEncogimientos, female: femaleEncogimientos },
  'curl-barra': { columns: 2, rows: 1, male: maleCurlBarra, female: femaleCurlBarra },
  'curl-mancuernas': {
    columns: 2,
    rows: 1,
    male: maleCurlMancuernas,
    female: femaleCurlMancuernas,
  },
  'curl-martillo': { columns: 2, rows: 1, male: maleCurlMartillo, female: femaleCurlMartillo },
  'curl-predicador': {
    columns: 2,
    rows: 1,
    male: maleCurlPredicador,
    female: femaleCurlPredicador,
  },
  'curl-polea': { columns: 2, rows: 1, male: maleCurlPolea, female: femaleCurlPolea },
  'curl-concentrado': {
    columns: 2,
    rows: 1,
    male: maleCurlConcentrado,
    female: femaleCurlConcentrado,
  },
  'curl-barra-z': { columns: 2, rows: 1, male: maleCurlBarraZ, female: femaleCurlBarraZ },
  'press-frances': { columns: 2, rows: 1, male: malePressFrances, female: femalePressFrances },
  'extension-triceps-polea': {
    columns: 2,
    rows: 1,
    male: maleExtensionTricepsPolea,
    female: femaleExtensionTricepsPolea,
  },
  'extension-triceps-cuerda': {
    columns: 2,
    rows: 1,
    male: maleExtensionTricepsCuerda,
    female: femaleExtensionTricepsCuerda,
  },
  'extension-triceps-mancuerna': {
    columns: 2,
    rows: 1,
    male: maleExtensionTricepsMancuerna,
    female: femaleExtensionTricepsMancuerna,
  },
  'press-banca-cerrado': {
    columns: 2,
    rows: 1,
    male: malePressBancaCerrado,
    female: femalePressBancaCerrado,
  },
  'patada-triceps': { columns: 2, rows: 1, male: malePatadaTriceps, female: femalePatadaTriceps },
  'fondos-banco': { columns: 2, rows: 1, male: maleFondosBanco, female: femaleFondosBanco },
  'curl-muneca': { columns: 2, rows: 1, male: maleCurlMuneca, female: femaleCurlMuneca },
  'colgarse-barra': { columns: 2, rows: 1, male: maleColgarseBarra, female: femaleColgarseBarra },
  plancha: { columns: 2, rows: 1, male: malePlancha, female: femalePlancha },
  'plancha-lateral': {
    columns: 2,
    rows: 1,
    male: malePlanchaLateral,
    female: femalePlanchaLateral,
  },
  abdominales: { columns: 2, rows: 1, male: maleAbdominales, female: femaleAbdominales },
  'crunch-bicicleta': {
    columns: 2,
    rows: 1,
    male: maleCrunchBicicleta,
    female: femaleCrunchBicicleta,
  },
  'elevacion-piernas': {
    columns: 2,
    rows: 1,
    male: maleElevacionPiernas,
    female: femaleElevacionPiernas,
  },
  'crunch-polea': { columns: 2, rows: 1, male: maleCrunchPolea, female: femaleCrunchPolea },
  'rueda-abdominal': {
    columns: 2,
    rows: 1,
    male: maleRuedaAbdominal,
    female: femaleRuedaAbdominal,
  },
  'russian-twist': { columns: 2, rows: 1, male: maleRussianTwist, female: femaleRussianTwist },
  'mountain-climbers': {
    columns: 2,
    rows: 1,
    male: maleMountainClimbers,
    female: femaleMountainClimbers,
  },
  sentadilla: { columns: 2, rows: 1, male: maleSentadilla, female: femaleSentadilla },
  'sentadilla-frontal': {
    columns: 2,
    rows: 1,
    male: maleSentadillaFrontal,
    female: femaleSentadillaFrontal,
  },
  'sentadilla-goblet': {
    columns: 2,
    rows: 1,
    male: maleSentadillaGoblet,
    female: femaleSentadillaGoblet,
  },
  prensa: { columns: 2, rows: 1, male: malePrensa, female: femalePrensa },
  'sentadilla-hack': {
    columns: 2,
    rows: 1,
    male: maleSentadillaHack,
    female: femaleSentadillaHack,
  },
  'extension-cuadriceps': {
    columns: 4,
    rows: 1,
    male: maleExtensionCuadriceps,
    female: femaleExtensionCuadriceps,
  },
  zancadas: { columns: 2, rows: 1, male: maleZancadas, female: femaleZancadas },
  'sentadilla-bulgara': {
    columns: 2,
    rows: 1,
    male: maleSentadillaBulgara,
    female: femaleSentadillaBulgara,
  },
  sentadillas: { columns: 2, rows: 1, male: maleSentadillas, female: femaleSentadillas },
  'sentadilla-salto': {
    columns: 2,
    rows: 1,
    male: maleSentadillaSalto,
    female: femaleSentadillaSalto,
  },
  'peso-muerto-rumano': {
    columns: 2,
    rows: 1,
    male: malePesoMuertoRumano,
    female: femalePesoMuertoRumano,
  },
  'curl-femoral-tumbado': {
    columns: 4,
    rows: 1,
    male: maleCurlFemoralTumbado,
    female: femaleCurlFemoralTumbado,
  },
  'curl-femoral-sentado': {
    columns: 4,
    rows: 1,
    male: maleCurlFemoralSentado,
    female: femaleCurlFemoralSentado,
  },
  'hip-thrust': { columns: 4, rows: 1, male: maleHipThrust, female: femaleHipThrust },
  'patada-gluteo-polea': {
    columns: 4,
    rows: 1,
    male: malePatadaGluteoPolea,
    female: femalePatadaGluteoPolea,
  },
  'abductores-maquina': {
    columns: 4,
    rows: 1,
    male: maleAbductoresMaquina,
    female: femaleAbductoresMaquina,
  },
  'puente-gluteo': { columns: 4, rows: 1, male: malePuenteGluteo, female: femalePuenteGluteo },
  'elevacion-gemelos-pie': {
    columns: 4,
    rows: 1,
    male: maleElevacionGemelosPie,
    female: femaleElevacionGemelosPie,
  },
  'elevacion-gemelos-sentado': {
    columns: 4,
    rows: 1,
    male: maleElevacionGemelosSentado,
    female: femaleElevacionGemelosSentado,
  },
  'kettlebell-swing': {
    columns: 4,
    rows: 1,
    male: maleKettlebellSwing,
    female: femaleKettlebellSwing,
  },
  clean: { columns: 4, rows: 1, male: maleClean, female: femaleClean },
  thruster: { columns: 4, rows: 1, male: maleThruster, female: femaleThruster },
  burpees: { columns: 4, rows: 1, male: maleBurpees, female: femaleBurpees, cycle: true },
  cinta: { columns: 4, rows: 1, male: maleCinta, female: femaleCinta, cycle: true },
  'bicicleta-fija': {
    columns: 4,
    rows: 1,
    male: maleBicicletaFija,
    female: femaleBicicletaFija,
    cycle: true,
  },
  'remo-ergometro': { columns: 4, rows: 1, male: maleRemoErgometro, female: femaleRemoErgometro },
  eliptica: { columns: 4, rows: 1, male: maleEliptica, female: femaleEliptica, cycle: true },
  'saltar-soga': {
    columns: 4,
    rows: 1,
    male: maleSaltarSoga,
    female: femaleSaltarSoga,
    cycle: true,
  },
  corriendo: { columns: 5, rows: 4, male: maleCorriendo, female: femaleCorriendo, cycle: true },
};
