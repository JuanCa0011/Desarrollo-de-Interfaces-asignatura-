import type { Product } from '../interfaces/Product';

interface Props {
  product: Product;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

const ProductCard: React.FC<Props> = ({ product }) => {
  return (
    <div className="card h-100 product-card">
      <figure className="figure m-0 product-card__cover">
        {/* Inicial del título como fondo por si la imagen no carga */}
        <span className="product-card__placeholder" aria-hidden="true">
          {product.titulo.charAt(0)}
        </span>
        {product.imagen && (
          <img
            src={product.imagen}
            className="figure-img product-card__img"
            alt={product.titulo}
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        )}
        {product.tecnologia && <span className="product-card__tech">{product.tecnologia}</span>}
        <figcaption className="product-card__caption">{product.titulo}</figcaption>
      </figure>

      <div className="card-body d-flex flex-column">
        <h5 className="card-title product-card__title">{product.titulo}</h5>
        {product.autor && <p className="card-text product-card__author">por {product.autor}</p>}

        {product.enlace_teaser && (
          <div className="ratio ratio-16x9 mb-3 product-card__video">
            <video controls preload="metadata">
              <source src={product.enlace_teaser} type="video/mp4" />
              {/* Alternativa si el navegador no soporta <video> */}
              <object data={product.enlace_teaser} type="video/mp4">
                Tu navegador no puede reproducir este vídeo.
              </object>
            </video>
          </div>
        )}

        <div className="mt-auto d-flex gap-2 flex-wrap">
          {product.enlace_comic && (
            <a href={product.enlace_comic} className="btn btn-sm product-card__btn" target="_blank" rel="noreferrer">
              Leer cómic
            </a>
          )}
          {product.enlace_video && (
            <a
              href={product.enlace_video}
              className="btn btn-sm product-card__btn product-card__btn--outline"
              target="_blank"
              rel="noreferrer"
            >
              Ver vídeo
            </a>
          )}
        </div>
      </div>

      <div className="card-footer product-card__footer">
        <time dateTime={product.created_at}>{formatDate(product.created_at)}</time>
      </div>
    </div>
  );
};

export default ProductCard;
