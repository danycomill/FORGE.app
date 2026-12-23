/** Metro convierte cada imagen importada en el número con el que React Native la encuentra. */
declare module '*.png' {
  const source: number;
  export default source;
}
