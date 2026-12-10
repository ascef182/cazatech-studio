-- CreateTable
CREATE TABLE "ChaveIA" (
    "userId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "provider" TEXT NOT NULL,
    "cofre" TEXT NOT NULL,
    "final" TEXT NOT NULL,
    "modeloTexto" TEXT NOT NULL DEFAULT '',
    "modeloImagem" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "ChaveIA_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "ChaveIA" ADD CONSTRAINT "ChaveIA_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
