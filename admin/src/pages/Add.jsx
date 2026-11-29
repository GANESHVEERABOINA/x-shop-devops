import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { backendUrl, canManageCatalog, currency, getSafeAdminErrorMessage } from '../utils/config';
import { assets } from '../assets/assets';

const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const Add = ({ token, adminProfile, onProductAdded }) => {
  const allowAdd = canManageCatalog(adminProfile);
  const [images, setImages] = useState([null, null, null, null]);
  const [previewUrls, setPreviewUrls] = useState([null, null, null, null]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Women');
  const [subCategory, setSubCategory] = useState('Topwear');
  const [bestseller, setBestseller] = useState(false);
  const [sizes, setSizes] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Create and clean up Object URLs without memory leaks
  useEffect(() => {
    const urls = images.map((file) => (file ? URL.createObjectURL(file) : null));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
    };
  }, [images]);

  const handleFileChange = (index, file) => {
    if (!file) return;
    setImages((prev) => prev.map((item, idx) => (idx === index ? file : item)));
  };

  const clearImage = (index) => {
    setImages((prev) => prev.map((item, idx) => (idx === index ? null : item)));
  };

  const toggleSize = (sz) => {
    setSizes((prev) => (prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]));
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!images.some(Boolean)) {
      toast.error('Please upload at least one product image');
      return;
    }
    if (sizes.length === 0) {
      toast.error('Please select at least one available size');
      return;
    }
    if (!price || Number(price) <= 0) {
      toast.error('Please enter a valid price');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('description', description.trim());
      formData.append('price', price);
      formData.append('category', category);
      formData.append('subCategory', subCategory);
      formData.append('bestseller', String(bestseller));
      formData.append('sizes', JSON.stringify(sizes));

      images.forEach((file, idx) => {
        if (file) formData.append(`image${idx + 1}`, file);
      });

      const response = await axios.post(`${backendUrl}/api/product/add`, formData, {
        headers: { token },
        timeout: 20000,
      });

      if (response.data.success) {
        toast.success('Product published to catalog');
        setName('');
        setDescription('');
        setPrice('');
        setSizes([]);
        setBestseller(false);
        setImages([null, null, null, null]);
        onProductAdded?.();
      } else {
        toast.error(response.data.message || 'Unable to publish product');
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn('[X·SHOP Add] Upload failed:', error?.response?.status || error?.message);
      }
      toast.error(
        getSafeAdminErrorMessage(
          error,
          'Unable to publish product right now. Please check your connection and try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!allowAdd) {
    return (
      <div className="admin-card p-8 max-w-2xl space-y-2">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Catalog Access Limited</h2>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Your current role ({adminProfile?.role || 'Viewer'}) does not include permission to add
          products. Contact the Primary Admin if catalog creation access is needed.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmitHandler} className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Add Product</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Upload product photography and publish to the X·SHOP catalog
        </p>
      </div>

      {/* Media Uploads */}
      <div className="admin-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Product Imagery (up to 4)
          </h3>
          <span className="text-[11px] text-[var(--text-secondary)]">
            3:4 portrait aspect recommended
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {images.map((file, idx) => (
            <div key={idx} className="space-y-1.5">
              <label
                htmlFor={`product-image-${idx + 1}`}
                className="block aspect-[3/4] admin-input overflow-hidden cursor-pointer relative group"
              >
                {previewUrls[idx] ? (
                  <img
                    src={previewUrls[idx]}
                    alt={`Product upload ${idx + 1}`}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center gap-2 bg-[var(--surface-subtle)]">
                    <img
                      src={assets.upload_area}
                      alt=""
                      className="w-10 h-10 object-contain opacity-65"
                    />
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Image {idx + 1}
                    </span>
                  </div>
                )}
                <input
                  id={`product-image-${idx + 1}`}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(idx, e.target.files?.[0])}
                  className="sr-only"
                />
              </label>

              {file && (
                <button
                  type="button"
                  onClick={() => clearImage(idx)}
                  className="text-[11px] text-[var(--text-error)] hover:underline cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Details */}
      <div className="admin-card p-5 sm:p-6 space-y-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Product Details
        </h3>

        <div className="space-y-1.5">
          <label htmlFor="add-prod-name" className="block text-xs font-medium text-[var(--text-primary)]">
            Product Name
          </label>
          <input
            id="add-prod-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tailored Wool Overcoat"
            className="w-full min-h-[42px] px-3.5 admin-input text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="add-prod-desc" className="block text-xs font-medium text-[var(--text-primary)]">
            Description
          </label>
          <textarea
            id="add-prod-desc"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe garment construction, fit, and fabric..."
            className="w-full p-3.5 admin-input text-sm resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="add-prod-cat" className="block text-xs font-medium text-[var(--text-primary)]">
              Category
            </label>
            <select
              id="add-prod-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[42px] px-3 admin-input text-sm cursor-pointer"
            >
              <option value="Women">Women</option>
              <option value="Men">Men</option>
              <option value="Kids">Kids</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="add-prod-sub" className="block text-xs font-medium text-[var(--text-primary)]">
              Garment Type
            </label>
            <select
              id="add-prod-sub"
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className="w-full min-h-[42px] px-3 admin-input text-sm cursor-pointer"
            >
              <option value="Topwear">Topwear</option>
              <option value="Bottomwear">Bottomwear</option>
              <option value="Winterwear">Winterwear</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="add-prod-price" className="block text-xs font-medium text-[var(--text-primary)]">
              Price ({currency})
            </label>
            <input
              id="add-prod-price"
              type="number"
              min={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="1999"
              className="w-full min-h-[42px] px-3.5 admin-input text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[var(--text-primary)]">
            Available Sizes
          </span>
          <div className="flex flex-wrap gap-2">
            {SIZE_OPTIONS.map((sz) => {
              const selected = sizes.includes(sz);
              return (
                <button
                  type="button"
                  key={sz}
                  onClick={() => toggleSize(sz)}
                  aria-pressed={selected}
                  className={`min-w-[46px] min-h-[40px] px-3 rounded-[6px] border text-xs font-medium cursor-pointer ${
                    selected
                      ? 'bg-[#14243D] border-[#14243D] text-white'
                      : 'admin-btn-secondary'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={bestseller}
            onChange={(e) => setBestseller(e.target.checked)}
            className="w-4 h-4 accent-[#14243D]"
          />
          <span>Feature in Signature Bestsellers</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] px-7 admin-btn-primary text-xs font-medium cursor-pointer disabled:opacity-50"
      >
        {submitting ? 'Publishing...' : 'Publish Product'}
      </button>
    </form>
  );
};

export default Add;
