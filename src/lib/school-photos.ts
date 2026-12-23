// Owner-supplied school photographs, stored as hosted assets in two sizes.
import s0 from "@/assets/school/0-640.webp.asset.json";
import l0 from "@/assets/school/0-1360.webp.asset.json";
import s3 from "@/assets/school/3-640.webp.asset.json";
import l3 from "@/assets/school/3-1360.webp.asset.json";
import s4 from "@/assets/school/4-640.webp.asset.json";
import l4 from "@/assets/school/4-1360.webp.asset.json";
import s7 from "@/assets/school/7-640.webp.asset.json";
import l7 from "@/assets/school/7-1360.webp.asset.json";
import s8 from "@/assets/school/8-640.webp.asset.json";
import l8 from "@/assets/school/8-1360.webp.asset.json";
import s11 from "@/assets/school/11-640.webp.asset.json";
import l11 from "@/assets/school/11-1360.webp.asset.json";
import s12 from "@/assets/school/12-640.webp.asset.json";
import l12 from "@/assets/school/12-1360.webp.asset.json";
import s16 from "@/assets/school/16-640.webp.asset.json";
import l16 from "@/assets/school/16-1360.webp.asset.json";
import s17 from "@/assets/school/17-640.webp.asset.json";
import l17 from "@/assets/school/17-1360.webp.asset.json";
import s19 from "@/assets/school/19-640.webp.asset.json";
import l19 from "@/assets/school/19-1360.webp.asset.json";
import s21 from "@/assets/school/21-640.webp.asset.json";
import l21 from "@/assets/school/21-1360.webp.asset.json";
import s24 from "@/assets/school/24-640.webp.asset.json";
import l24 from "@/assets/school/24-1360.webp.asset.json";
import classroom from "@/assets/school/classroom.webp.asset.json";

export const schoolPhotos = {
  0: { small: s0.url, large: l0.url },
  3: { small: s3.url, large: l3.url },
  4: { small: s4.url, large: l4.url },
  7: { small: s7.url, large: l7.url },
  8: { small: s8.url, large: l8.url },
  11: { small: s11.url, large: l11.url },
  12: { small: s12.url, large: l12.url },
  16: { small: s16.url, large: l16.url },
  17: { small: s17.url, large: l17.url },
  19: { small: s19.url, large: l19.url },
  21: { small: s21.url, large: l21.url },
  24: { small: s24.url, large: l24.url },
} as const;
export const classroomUrl = classroom.url;

/** Responsive image candidates for a large school photograph; undefined for any other image. */
export const photoSet = (src: string) => {
  const photo = Object.values(schoolPhotos).find((p) => p.large === src);
  return photo ? `${photo.small} 640w, ${src} 1280w` : undefined;
};

/** The smaller copy of a large school photograph, for grids and thumbnails. */
export const smallPhoto = (src: string) =>
  Object.values(schoolPhotos).find((p) => p.large === src)?.small ?? src;
