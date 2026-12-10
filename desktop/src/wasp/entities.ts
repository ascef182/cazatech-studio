// Os mesmos formatos do schema.prisma da versão web, sem o servidor.
export const USUARIO_LOCAL = "local";

export type Brand = {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  name: string;
  handle: string;
  area: string;
  tone: string;
  color: string;
  theme: string;
  font: string;
  logoId: string | null;
};

export type Carousel = {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  brandId: string;
  title: string;
  format: string;
  status: string;
  date: Date | null;
  caption: string;
  slides: unknown;
};

// Na versão web a imagem fica em bytes no banco; aqui guardamos o próprio data URL.
export type Image = { id: string; createdAt: Date; userId: string; kind: string; dataUrl: string };
