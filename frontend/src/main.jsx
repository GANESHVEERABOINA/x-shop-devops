import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { BrowserRouter } from 'react-router-dom';
import { loadPublicConfig } from './config/siteConfig';
import ShopContextProvider from './context/ShopContext.jsx';

const render = () => ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ShopContextProvider>
      <App />
    </ShopContextProvider>
  </BrowserRouter>
);

loadPublicConfig().finally(render);
