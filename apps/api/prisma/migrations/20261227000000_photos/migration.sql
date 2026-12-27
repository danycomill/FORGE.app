-- T-18: publicaciones de fotos y fotos en los comentarios.
-- AlterEnum
ALTER TYPE "PostType" ADD VALUE 'photo';

-- AlterTable
ALTER TABLE "Comment" ADD COLUMN "imageUrl" TEXT;
