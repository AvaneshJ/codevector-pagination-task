"use client";

import { useState, useEffect, useCallback } from "react";

// Types matching your Node.js backend response
interface Product {
  id: number;
  name: string;
  category: string;
  price: string;
  updated_at: string;
}

interface Meta {
  limit: number;
  count: number;
  next_cursor: string | null;
}

export default function ProductBrowser() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination & Filter State
  const [category, setCategory] = useState<string>("");
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Build the URL with current filters and the active cursor
      const activeCursor = cursorStack[currentIndex];
      const url = new URL("https://codevector-backend-nts8.onrender.com/api/products");
      url.searchParams.append("limit", "50");
      if (category) url.searchParams.append("category", category);
      if (activeCursor) url.searchParams.append("cursor", activeCursor);

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch products");

      const json = await res.json();
      setProducts(json.data);
      setNextCursor(json.meta.next_cursor);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [category, cursorStack, currentIndex]);

  // Refetch when the cursor index or category changes
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Handlers
  const handleNextPage = () => {
    if (!nextCursor) return;
    
    // If we are navigating forward to a new page, push the cursor to the stack
    if (currentIndex === cursorStack.length - 1) {
      setCursorStack((prev) => [...prev, nextCursor]);
    }
    setCurrentIndex((prev) => prev + 1);
  };

  const handlePrevPage = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategory(e.target.value);
    // Reset pagination when filter changes
    setCursorStack([null]);
    setCurrentIndex(0);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-gray-900">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h1 className="text-2xl font-bold">Product Catalog</h1>
          
          <div className="flex items-center space-x-4 mt-4 md:mt-0">
            <label htmlFor="category" className="font-medium text-gray-600">Filter:</label>
            <select 
              id="category"
              value={category} 
              onChange={handleCategoryChange}
              className="border border-gray-300 rounded-md p-2 bg-white"
            >
              <option value="">All Categories</option>
              <option value="Electronics">Electronics</option>
              <option value="Clothing">Clothing</option>
              <option value="Home & Kitchen">Home & Kitchen</option>
              <option value="Books">Books</option>
              <option value="Sports">Sports</option>
              <option value="Beauty">Beauty</option>
            </select>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          {error && <div className="p-4 text-red-500 bg-red-50">{error}</div>}
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-100 border-b border-gray-200">
                  <th className="p-4 font-semibold text-gray-700">ID</th>
                  <th className="p-4 font-semibold text-gray-700">Name</th>
                  <th className="p-4 font-semibold text-gray-700">Category</th>
                  <th className="p-4 font-semibold text-gray-700">Price</th>
                  <th className="p-4 font-semibold text-gray-700">Updated At</th>
                </tr>
              </thead>
              <tbody className={`divide-y divide-gray-100 transition-opacity duration-200 ${loading ? 'opacity-50' : 'opacity-100'}`}>
                {products.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-500">No products found.</td>
                  </tr>
                ) : (
                  products.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="p-4 text-gray-500">#{product.id}</td>
                      <td className="p-4 font-medium">{product.name}</td>
                      <td className="p-4">
                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                          {product.category}
                        </span>
                      </td>
                      <td className="p-4">${product.price}</td>
                      <td className="p-4 text-sm text-gray-500">
                        {new Date(product.updated_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Controls */}
        <div className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500">
            Page {currentIndex + 1}
          </p>
          <div className="flex space-x-2">
            <button
              onClick={handlePrevPage}
              disabled={currentIndex === 0 || loading}
              className="px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition"
            >
              Previous
            </button>
            <button
              onClick={handleNextPage}
              disabled={!nextCursor || loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition"
            >
              Next
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
