import { useState } from "react";
import { ImageOff } from "lucide-react";

function getImages(product) {
    const images = Array.isArray(product.images)
        ? product.images
        : product.images
          ? [product.images]
          : [];

    return images
        .map((image) => typeof image === "string" ? image : image?.url || image?.src)
        .filter(Boolean);
}

export default function ProductGallery({ product }) {
    const images = getImages(product);
    const [selectedImage, setSelectedImage] = useState(images[0] || "");

    if (images.length === 0) {
        return (
            <div className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-2xl bg-zinc-100 text-zinc-400">
                <ImageOff size={36} />
                <span className="text-sm">No product image available</span>
            </div>
        );
    }

    return (
        <div>
            <div className="flex min-h-80 items-center justify-center rounded-2xl bg-zinc-50 p-8">
                <img
                    src={selectedImage}
                    alt={product.name || product.title || "Product"}
                    className="max-h-[440px] w-full object-contain"
                />
            </div>
            {images.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto">
                    {images.map((image, index) => (
                        <button
                            key={`${image}-${index}`}
                            type="button"
                            onClick={() => setSelectedImage(image)}
                            aria-label={`View product image ${index + 1}`}
                            aria-pressed={selectedImage === image}
                            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border bg-white p-2 ${
                                selectedImage === image ? "border-zinc-900" : "border-zinc-200"
                            }`}
                        >
                            <img
                                src={image}
                                alt=""
                                className="h-full w-full object-contain"
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
