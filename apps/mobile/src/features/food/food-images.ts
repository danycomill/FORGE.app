import art_egg from '../../../assets/forge/egg.jpg';
import art_avocado from '../../../assets/forge/avocado.jpg';
import art_beef from '../../../assets/forge/beef.jpg';
import art_potato from '../../../assets/forge/potato.jpg';
import art_arugula from '../../../assets/forge/arugula.jpg';
import art_pear from '../../../assets/forge/pear.jpg';
import art_scrambled from '../../../assets/forge/scrambled.jpg';
import art_banana from '../../../assets/forge/banana.jpg';
import art_berries from '../../../assets/forge/berries.jpg';
import art_chicken from '../../../assets/forge/chicken.jpg';
import art_quinoa from '../../../assets/forge/quinoa.jpg';
import art_oil from '../../../assets/forge/oil.jpg';
import art_broccoli from '../../../assets/forge/broccoli.jpg';
import art_salmon from '../../../assets/forge/salmon.jpg';
import art_strawberry from '../../../assets/forge/strawberry.jpg';
import art_apple_red from '../../../assets/forge/apple-red.jpg';
import art_orange from '../../../assets/forge/orange.jpg';
import art_kiwi from '../../../assets/forge/kiwi.jpg';
import art_pasta from '../../../assets/forge/pasta.jpg';
import art_carrot from '../../../assets/forge/carrot.jpg';
import art_spinach from '../../../assets/forge/spinach.jpg';
import type { ImageSourcePropType } from 'react-native';

export const foodImages: Partial<Record<string, ImageSourcePropType>> = {
  'Huevo duro': art_egg,
  'Aguacate (palta)': art_avocado,
  'Carne molida 95 % magra': art_beef,
  'Papa hervida': art_potato,
  Rúcula: art_arugula,
  Pera: art_pear,
  'Huevo revuelto': art_scrambled,
  Banana: art_banana,
  Arándanos: art_berries,
  'Pechuga de pollo a la plancha': art_chicken,
  'Quinoa cocida': art_quinoa,
  'Aceite de oliva': art_oil,
  'Brócoli cocido': art_broccoli,
  'Salmón a la plancha': art_salmon,
  'Frutillas (fresas)': art_strawberry,
  Manzana: art_apple_red,
  Naranja: art_orange,
  Kiwi: art_kiwi,
  'Pasta casera cocida': art_pasta,
  'Zanahoria cruda': art_carrot,
  'Espinaca cruda': art_spinach,
};
