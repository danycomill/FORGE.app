/** Metro convierte cada imagen importada en el número con el que React Native la encuentra. */
declare module '*.png' {
  const source: number;
  export default source;
}
declare module '*.webp' {
  const source: import('react-native').ImageRequireSource;
  export default source;
}
/** Lo mismo con una fuente que su paquete no exporta por peso. */
declare module '*.ttf' {
  const source: number;
  export default source;
}

declare module '*.jpg' {
  const source: import('react-native').ImageRequireSource;
  export default source;
}
