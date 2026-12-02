import type { GalleryItem } from "../experiences/gallery";

// Same order as galleryItems; the image and its position never change, only the words.
export const galleryEs: Pick<GalleryItem, "title" | "type" | "description" | "alt">[] = [
  {
    title: "Detalle de banco",
    type: "Mueble / Estudio de detalle",
    description:
      "Estudio de cerca de la construcción del banco: ensambles, transiciones entre materiales y la relación entre la estructura de madera y la superficie de cuero.",
    alt: "Primer plano de un banco de madera con el detalle de sus ensambles y del asiento de cuero.",
  },
  {
    title: "Mortero y maja",
    type: "Objeto / Estudio de materiales",
    description:
      "Estudio de materiales que une piedra y madera en un objeto doméstico compacto, con énfasis en el peso, el agarre y el contraste táctil.",
    alt: "Mortero de piedra y maja de madera presentados como estudio de materiales.",
  },
  {
    title: "Serie de radios portátiles",
    type: "Producto / Estudio CMF",
    description:
      "Una familia de radios portátiles que explora una geometría repetida, controles físicos y variaciones de color, material y acabado.",
    alt: "Serie de radios portátiles con distintos colores, materiales y controles físicos.",
  },
  {
    title: "Banco de madera",
    type: "Mueble / Estudio de asientos",
    description:
      "Estudio de un banco mínimo, construido sobre una estructura clara, proporciones contenidas y un asiento tapizado continuo.",
    alt: "Banco de madera minimalista con un asiento tapizado continuo.",
  },
  {
    title: "Sillón menta",
    type: "Mueble / Estudio de asientos",
    description:
      "Concepto de sillón que combina tapizado blando con una estructura tubular a la vista y un perfil visual deliberadamente liviano.",
    alt: "Sillón tapizado en color menta con estructura tubular a la vista.",
  },
  {
    title: "Interior en sombras",
    type: "Interior / Estudio espacial",
    description:
      "Composición de interior centrada en el contraste, la sombra y la textura de las superficies para crear profundidad con una paleta de materiales contenida.",
    alt: "Escena interior con dos sillones bajo un arco oscuro, una obra enmarcada cálida y fuertes sombras de hojas sobre paredes verdes texturadas.",
  },
  {
    title: "Interior azul",
    type: "Interior / Estudio espacial",
    description:
      "Estudio de interior con superficies azules saturadas, ubicación del mobiliario e iluminación controlada para dar forma a una composición espacial compacta.",
    alt: "Estudio de interior azul con mobiliario e iluminación arquitectónica controlada.",
  },
  {
    title: "Serie de sillas",
    type: "Mueble / Familia de producto",
    description:
      "Una familia de sillas desarrollada sobre una lógica estructural repetible, variaciones de color y un modo de ensamblaje coherente.",
    alt: "Serie de sillas que comparten un mismo lenguaje estructural con variaciones de color.",
  },
  {
    title: "Kempo",
    type: "Marca / Dirección de arte",
    description:
      "Estudio de dirección de marca que combina imágenes de campaña, tipografía y un sistema gráfico controlado en un único lenguaje visual.",
    alt: "Composición de la marca Kempo que combina imágenes de campaña y tipografía.",
  },
  {
    title: "Magnolias",
    type: "Marca / Identidad editorial",
    description:
      "Composición de identidad y editorial que combina tipografía con ilustración botánica para crear un sistema visual flexible.",
    alt: "Composición de identidad de Magnolias que combina tipografía e ilustración botánica.",
  },
];
