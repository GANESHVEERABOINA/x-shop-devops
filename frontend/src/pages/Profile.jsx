import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getSafeClientMessage } from '../config/siteConfig';

const Profile = () => {
  const { token, backendUrl, userData, fetchUserProfile, navigate, setToken, setCartItems } =
    useContext(ShopContext);

  useDocumentTitle('My Account');

  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [address, setAddress] = useState({
    type: 'Home',
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: 'India',
    phone: '',
  });

  if (!token) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="border border-[#F59E0B]/40 bg-[#111827] p-8 sm:p-10 space-y-4">
          <h1 className="font-serif text-3xl font-medium text-[#FDE68A]">
            Sign In to Your Account
          </h1>
          <p className="text-xs text-[#CBD5E1]">
            Access your saved delivery addresses, wishlist, and order history.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login', { state: { from: '/profile' } })}
            className="min-h-[44px] px-7 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/user/add-address`,
        { address },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.success('Address saved to your account');
        setAddress({
          type: 'Home',
          street: '',
          city: '',
          state: '',
          zipcode: '',
          country: 'India',
          phone: '',
        });
        setShowAddForm(false);
        fetchUserProfile?.(token);
      } else {
        toast.error(res.data.message || 'Unable to save address right now.');
      }
    } catch (error) {
      toast.error(getSafeClientMessage(error, 'Unable to save address right now.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('token');
    setToken('');
    setCartItems({});
    navigate('/login');
  };

  const addresses = userData?.addresses || [];

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-[#F59E0B]/35 pb-5">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#FBBF24]">
          Account
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A] mt-1">
          My Profile
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Summary */}
        <div className="lg:col-span-4 space-y-5">
          <div className="border border-[#F59E0B]/35 bg-[#111827] p-6 space-y-2">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#FBBF24]">Member</p>
            <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
              {userData?.name || 'X-SHOP Member'}
            </h2>
            {userData?.email && <p className="text-xs text-[#CBD5E1]">{userData.email}</p>}
          </div>

          <nav aria-label="Account navigation" className="border border-[#F59E0B]/35 bg-[#111827] divide-y divide-[#F59E0B]/25 text-xs font-medium">
            <Link
              to="/orders"
              className="flex items-center justify-between px-5 py-4 text-[#F8FAFC] hover:bg-[#1E293B] hover:text-[#FBBF24]"
            >
              <span>Order History</span>

            </Link>
            <Link
              to="/wishlist"
              className="flex items-center justify-between px-5 py-4 text-[#F8FAFC] hover:bg-[#1E293B] hover:text-[#FBBF24]"
            >
              <span>Saved Wishlist</span>

            </Link>
            <Link
              to="/cart"
              className="flex items-center justify-between px-5 py-4 text-[#F8FAFC] hover:bg-[#1E293B] hover:text-[#FBBF24]"
            >
              <span>Shopping Bag</span>

            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center justify-between px-5 py-4 text-[#FDA4AF] hover:bg-[#1E293B] cursor-pointer text-left"
            >
              <span>Sign Out</span>

            </button>
          </nav>
        </div>

        {/* Saved Addresses */}
        <div className="lg:col-span-8 border border-[#F59E0B]/35 bg-[#111827] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F59E0B]/30 pb-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
                Delivery Addresses
              </h2>
              <p className="text-xs text-[#CBD5E1] mt-0.5">
                Saved addresses available during checkout
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[42px] px-5 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold uppercase tracking-[0.12em] cursor-pointer self-start sm:self-auto"
            >
              {showAddForm ? 'Cancel' : 'Add address'}
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleSaveAddress} className="bg-[#0F172A] border border-[#F59E0B]/35 p-5 space-y-4">
              <div className="flex items-center gap-2">
                {['Home', 'Work', 'Other'].map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setAddress((prev) => ({ ...prev, type: t }))}
                    className={`min-h-[38px] px-4 border text-xs font-medium cursor-pointer ${
                      address.type === t
                        ? 'bg-[#F59E0B] border-[#F59E0B] text-[#090D16] font-bold'
                        : 'bg-[#111827] border-[#F59E0B]/35 text-[#F8FAFC]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="prof-street" className="sr-only">Street address</label>
                <input
                  id="prof-street"
                  type="text"
                  required
                  placeholder="Street address / House no."
                  value={address.street}
                  onChange={(e) => setAddress((p) => ({ ...p, street: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 border border-[#F59E0B]/35 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1] outline-none focus:border-[#FBBF24]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={address.city}
                  onChange={(e) => setAddress((p) => ({ ...p, city: e.target.value }))}
                  className="min-h-[44px] px-3.5 border border-[#F59E0B]/35 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1] outline-none focus:border-[#FBBF24]"
                />
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={address.state}
                  onChange={(e) => setAddress((p) => ({ ...p, state: e.target.value }))}
                  className="min-h-[44px] px-3.5 border border-[#F59E0B]/35 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1] outline-none focus:border-[#FBBF24]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <input
                  type="text"
                  required
                  placeholder="Postal code"
                  value={address.zipcode}
                  onChange={(e) => setAddress((p) => ({ ...p, zipcode: e.target.value }))}
                  className="min-h-[44px] px-3.5 border border-[#F59E0B]/35 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1] outline-none focus:border-[#FBBF24]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone number"
                  value={address.phone}
                  onChange={(e) => setAddress((p) => ({ ...p, phone: e.target.value }))}
                  className="min-h-[44px] px-3.5 border border-[#F59E0B]/35 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1] outline-none focus:border-[#FBBF24]"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Address'}
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-[#F8FAFC]">No addresses saved yet.</p>
              <p className="text-xs text-[#CBD5E1]">
                Add an address above or complete an order to store one automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((addr, idx) => (
                <div
                  key={addr.id || idx}
                  className="border border-[#F59E0B]/35 bg-[#0F172A] p-5 space-y-1.5"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FBBF24]">
                    {addr.type || 'Home'}
                  </span>
                  <p className="text-sm font-medium text-[#F8FAFC] pt-1">{addr.street}</p>
                  <p className="text-xs text-[#CBD5E1]">
                    {addr.city}, {addr.state} — {addr.zipcode}
                  </p>
                  <p className="text-xs text-[#CBD5E1]">{addr.phone}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
