import fs from 'node:fs/promises';
import { v2 as cloudinary } from 'cloudinary';
import productModel from '../models/productModel.js';
import { cleanString, isValidObjectId } from '../utils/security.js';

const uploadImageFile = async (file) => {
  if (file.buffer) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { resource_type: 'image' },
        (error, result) => {
          if (error || !result?.secure_url) {
            reject(error || new Error('Cloudinary upload failed'));
            return;
          }
          resolve(result.secure_url);
        }
      );
      stream.end(file.buffer);
    });
  }
  try {
    const result = await cloudinary.uploader.upload(file.path, { resource_type: 'image' });
    return result.secure_url;
  } finally {
    if (file.path) {
      await fs.unlink(file.path).catch(() => {});
    }
  }
};

const parseSizes = (rawSizes) => {
  let parsed = rawSizes;
  if (typeof rawSizes === 'string') {
    try {
      parsed = JSON.parse(rawSizes);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;
  const cleaned = parsed.map((s) => cleanString(String(s))).filter(Boolean);
  return cleaned.length > 0 ? cleaned : null;
};

const addProduct = async (req, res) => {
  try {
    const name = cleanString(req.body?.name);
    const description = cleanString(req.body?.description);
    const category = cleanString(req.body?.category);
    const subCategory = cleanString(req.body?.subCategory);
    const numericPrice = Number(req.body?.price);
    const parsedSizes = parseSizes(req.body?.sizes);
    const bestseller = req.body?.bestseller === 'true' || req.body?.bestseller === true;

    if (!name || !description || !category || !subCategory) {
      return res.status(400).json({ success: false, message: 'All product text fields are required' });
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Enter a valid positive price' });
    }
    if (!parsedSizes) {
      return res.status(400).json({ success: false, message: 'At least one valid size is required' });
    }

    const files = req.files || {};
    const images = ['image1', 'image2', 'image3', 'image4']
      .map((field) => files[field]?.[0])
      .filter(Boolean);

    if (images.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one product image is required' });
    }

    const imagesUrl = await Promise.all(images.map(uploadImageFile));

    const product = new productModel({
      name,
      description,
      category,
      price: numericPrice,
      subCategory,
      bestseller,
      soldOut: false,
      sizes: parsedSizes,
      image: imagesUrl,
      date: Date.now(),
    });

    await product.save();
    return res.status(201).json({ success: true, message: 'Product Added' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to publish product right now' });
  }
};

const listProducts = async (_req, res) => {
  try {
    const products = await productModel.find({});
    return res.json({ success: true, products });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load products right now' });
  }
};

const removeProduct = async (req, res) => {
  try {
    const id = cleanString(req.body?.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Valid product ID is required' });
    }
    const deleted = await productModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.json({ success: true, message: 'Product Removed' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to remove product right now' });
  }
};

const singleProduct = async (req, res) => {
  try {
    const productId = cleanString(req.body?.productId);
    if (!isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Valid product ID is required' });
    }
    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.json({ success: true, product });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load product right now' });
  }
};

const updateProductPrice = async (req, res) => {
  try {
    const id = cleanString(req.body?.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Valid product ID is required' });
    }

    const updateFields = {};
    if (req.body?.name !== undefined) {
      const cleanName = cleanString(req.body.name);
      if (!cleanName) {
        return res.status(400).json({ success: false, message: 'Product name cannot be empty' });
      }
      updateFields.name = cleanName;
    }
    if (req.body?.price !== undefined) {
      const numPrice = Number(req.body.price);
      if (!Number.isFinite(numPrice) || numPrice <= 0) {
        return res.status(400).json({ success: false, message: 'Enter a valid positive price' });
      }
      updateFields.price = numPrice;
    }
    if (req.body?.sizes !== undefined) {
      const parsedSizes = parseSizes(req.body.sizes);
      if (!parsedSizes) {
        return res.status(400).json({ success: false, message: 'At least one size is required' });
      }
      updateFields.sizes = parsedSizes;
    }
    if (typeof req.body?.soldOut === 'boolean') updateFields.soldOut = req.body.soldOut;
    if (typeof req.body?.bestseller === 'boolean') updateFields.bestseller = req.body.bestseller;
    if (req.body?.category !== undefined) {
      const cat = cleanString(req.body.category);
      if (cat) updateFields.category = cat;
    }
    if (req.body?.subCategory !== undefined) {
      const subCat = cleanString(req.body.subCategory);
      if (subCat) updateFields.subCategory = subCat;
    }

    const updatedProduct = await productModel.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    return res.json({
      success: true,
      message: 'Product updated successfully',
      product: updatedProduct,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update product right now' });
  }
};

export { listProducts, addProduct, removeProduct, singleProduct, updateProductPrice };
