import { MAX_FOTO_BYTES, validarFoto } from './foto-picker';

function archivoFalso(nombre: string, tipo: string, tamano = 1024): File {
  return new File([new Uint8Array(tamano)], nombre, { type: tipo });
}

describe('validarFoto', () => {
  it('acepta JPG, PNG y WebP', () => {
    expect(validarFoto(archivoFalso('a.jpg', 'image/jpeg'))).toBeNull();
    expect(validarFoto(archivoFalso('a.png', 'image/png'))).toBeNull();
    expect(validarFoto(archivoFalso('a.webp', 'image/webp'))).toBeNull();
  });

  it('rechaza otros formatos con el mensaje del back', () => {
    const error = validarFoto(archivoFalso('a.gif', 'image/gif'));
    expect(error).toContain('Solo JPG, PNG o WEBP');
  });

  it('rechaza archivos mayores a 2 MB y acepta el límite exacto', () => {
    expect(validarFoto(archivoFalso('a.jpg', 'image/jpeg', MAX_FOTO_BYTES + 1))).toContain('2 MB');
    expect(validarFoto(archivoFalso('a.jpg', 'image/jpeg', MAX_FOTO_BYTES))).toBeNull();
  });
});
