import { Pencil, Plus } from "lucide-react";
import { getImageList } from "@/utils/Adminhelpers";
import { inputClass, Spinner, Thumb } from "@/components/Ui";

export default function ProductForm({ form, setForm, editingProductId, saving, formError, onSubmit, onCancel }) {
    const imageUrls = getImageList(form.images);

    return (
        <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm lg:sticky lg:top-28">
            <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
                    {editingProductId ? <Pencil size={17} /> : <Plus size={18} />}
                </div>
                <h2 className="text-lg font-semibold text-zinc-950">{editingProductId ? "Edit product" : "Add product"}</h2>
            </div>

            {formError && (
                <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {formError}
                </p>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
                <label className="block text-sm text-zinc-700">
                    Name
                    <input
                        required
                        minLength={3}
                        maxLength={50}
                        placeholder="e.g. Wireless Headphones"
                        value={form.name}
                        onChange={(event) => setForm({ ...form, name: event.target.value })}
                        className={inputClass}
                    />
                </label>

                <label className="block text-sm text-zinc-700">
                    Description
                    <textarea
                        required
                        minLength={10}
                        maxLength={200}
                        rows={3}
                        placeholder="Short description (10-200 characters)"
                        value={form.description}
                        onChange={(event) => setForm({ ...form, description: event.target.value })}
                        className={inputClass}
                    />
                    <span className="mt-1 block text-right text-xs text-zinc-400">{form.description.length}/200</span>
                </label>

                <div className="grid grid-cols-2 gap-4">
                    <label className="block text-sm text-zinc-700">
                        Category
                        <input
                            required
                            placeholder="Electronics"
                            value={form.category}
                            onChange={(event) => setForm({ ...form, category: event.target.value })}
                            className={inputClass}
                        />
                    </label>
                    <label className="block text-sm text-zinc-700">
                        Stock
                        <input
                            required
                            type="number"
                            min="0"
                            step="1"
                            value={form.stock}
                            onChange={(event) => setForm({ ...form, stock: event.target.value })}
                            className={inputClass}
                        />
                    </label>
                </div>

                <label className="block text-sm text-zinc-700">
                    Price ($)
                    <input
                        required
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={form.price}
                        onChange={(event) => setForm({ ...form, price: event.target.value })}
                        className={inputClass}
                    />
                </label>

                <label className="block text-sm text-zinc-700">
                    Images
                    <span className="ml-1 text-xs text-zinc-400">(one URL per line)</span>
                    <textarea
                        required
                        rows={3}
                        placeholder="https://..."
                        value={form.images}
                        onChange={(event) => setForm({ ...form, images: event.target.value })}
                        className={inputClass}
                    />
                </label>

                {imageUrls.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {imageUrls.map((url, i) => (
                            <Thumb key={`${url}-${i}`} src={url} alt={`Preview ${i + 1}`} size="h-16 w-16" />
                        ))}
                    </div>
                )}

                <div className="flex gap-3 pt-1">
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex flex-1 items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving && <Spinner />}
                        {saving ? "Saving…" : editingProductId ? "Save changes" : "Add product"}
                    </button>
                    {editingProductId && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="rounded-md border border-zinc-200 px-4 py-2.5 text-sm text-zinc-700 transition hover:bg-zinc-100"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>
        </section>
    );
}