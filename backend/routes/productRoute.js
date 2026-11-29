import express from 'express';
import { listProducts, addProduct, removeProduct, singleProduct, updateProductPrice } from '../controllers/productController.js';
import upload from '../middleware/multer.js';
import adminAuth from '../middleware/adminAuth.js';
import requireRole from '../middleware/roleAuth.js';

const productRouter = express.Router();
const CATALOG_ROLES = ['Primary Admin', 'Manager', 'Inventory Manager'];

productRouter.post(
  '/add',
  adminAuth,
  requireRole(...CATALOG_ROLES),
  upload.fields([
    { name: 'image1', maxCount: 1 },
    { name: 'image2', maxCount: 1 },
    { name: 'image3', maxCount: 1 },
    { name: 'image4', maxCount: 1 },
  ]),
  addProduct
);
productRouter.post('/remove', adminAuth, requireRole(...CATALOG_ROLES), removeProduct);
productRouter.post('/single', singleProduct);
productRouter.get('/list', listProducts);
productRouter.post('/update', adminAuth, requireRole(...CATALOG_ROLES), updateProductPrice);

export default productRouter;
