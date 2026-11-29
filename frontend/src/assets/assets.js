import womenEditorial from './editorial/women.webp';
import menEditorial from './editorial/men.webp';
import kidsEditorial from './editorial/kids.webp';
import atelierEditorial from './editorial/atelier.webp';
import contactEditorial from './editorial/contact.webp';

export const editorialAssets = {
  women: womenEditorial,
  men: menEditorial,
  kids: kidsEditorial,
  atelier: atelierEditorial,
  contact: contactEditorial,
};

export const PRODUCT_IMAGE_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 400'%3E%3Crect width='300' height='400' fill='%23F5F5F3'/%3E%3Crect x='110' y='150' width='80' height='96' fill='none' stroke='%23DDDCD7' stroke-width='2'/%3E%3Cpath d='M125 225l18-22 14 16 10-12 18 18' fill='none' stroke='%2314243D' stroke-opacity='0.35' stroke-width='2'/%3E%3C/svg%3E";

export const handleProductImageError = (event) => {
  const img = event?.currentTarget;
  if (!img || img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = PRODUCT_IMAGE_FALLBACK;
};
