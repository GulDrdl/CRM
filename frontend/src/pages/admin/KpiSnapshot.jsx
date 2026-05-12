import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import AdminLayout from '../../components/AdminLayout';

export default function KpiSnapshot() {
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSnapshot();
  }, []);

  const fetchSnapshot = async () => {
    try {
      const response = await axios.get('/api/admin/kpi/snapshot');
      setSnapshot(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            <p className="mt-4 text-slate-600">KPI yükleniyor...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
          <h2 className="text-red-800 font-bold">Hata</h2>
          <p className="text-red-700">{error}</p>
          <button
            onClick={fetchSnapshot}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Tekrar Dene
          </button>
        </div>
      </AdminLayout>
    );
  }

  if (!snapshot) {
    return (
      <AdminLayout>
        <div className="p-6 text-center text-slate-600">Veri bulunamadı</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">KPI </h1>
            <p className="text-slate-600 mt-2">
              Toplam {snapshot.total_customers.toLocaleString('tr-TR')} müşteri | 
              Güncelleme: {new Date(snapshot.timestamp).toLocaleString('tr-TR')}
            </p>
          </div>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Dashboard'a Geri Dön
          </button>
        </div>

        {/* Activity Metrics */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center">
            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full mr-2 text-sm">📊</span>
            Aktivite Metrikleri
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Avg Login Frequency */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Ort. Login Sıklığı</div>
              <div className="text-3xl font-bold text-blue-600">
                {snapshot.activity_metrics.avg_login_frequency.toFixed(2)}
              </div>
              <div className="text-xs text-slate-500 mt-2">/hafta</div>
            </div>

            {/* Avg Session Duration */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-cyan-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Ort. Oturum Süresi</div>
              <div className="text-3xl font-bold text-cyan-600">
                {snapshot.activity_metrics.avg_session_duration.toFixed(1)}
              </div>
              <div className="text-xs text-slate-500 mt-2">dakika</div>
            </div>

            {/* Avg Pages Per Session */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-teal-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Ort. Sayfa/Oturum</div>
              <div className="text-3xl font-bold text-teal-600">
                {snapshot.activity_metrics.avg_pages_per_session.toFixed(1)}
              </div>
              <div className="text-xs text-slate-500 mt-2">sayfa</div>
            </div>

            {/* Mobile Usage */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-emerald-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Mobil Kullanım</div>
              <div className="text-3xl font-bold text-emerald-600">
                {snapshot.activity_metrics.mobile_usage_percent.toFixed(1)}%
              </div>
              <div className="text-xs text-slate-500 mt-2">kullanıcılar</div>
            </div>
          </div>
        </div>

        {/* Sales/Revenue Metrics */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center">
            <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full mr-2 text-sm">💰</span>
            Satış & Gelir Metrikleri
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Revenue */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Toplam Gelir</div>
              <div className="text-3xl font-bold text-green-600">
                ${snapshot.sales_metrics.total_revenue.toFixed(0)}
              </div>
              <div className="text-xs text-slate-500 mt-2">tüm satışlar</div>
            </div>

            {/* Total Orders */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-orange-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Toplam Siparişler</div>
              <div className="text-3xl font-bold text-orange-600">
                {snapshot.sales_metrics.total_orders_placed.toLocaleString('tr-TR')}
              </div>
              <div className="text-xs text-slate-500 mt-2">siparişler</div>
            </div>

            {/* Avg Discount Rate */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-rose-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Ort. İndirim Oranı</div>
              <div className="text-3xl font-bold text-rose-600">
                {snapshot.sales_metrics.avg_discount_rate.toFixed(1)}%
              </div>
              <div className="text-xs text-slate-500 mt-2">kullanılan</div>
            </div>

            {/* Avg Cart Abandonment */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Ort. Sepet Terki Oranı</div>
              <div className="text-3xl font-bold text-red-600">
                {snapshot.sales_metrics.avg_cart_abandonment_rate.toFixed(1)}%
              </div>
              <div className="text-xs text-slate-500 mt-2">terk edilen</div>
            </div>
          </div>
        </div>

        {/* Loyalty Metrics */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center">
            <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full mr-2 text-sm">❤️</span>
            Sadakat Metrikleri
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Avg Churn Risk */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Ort. Kayıp Riski</div>
              <div className="text-3xl font-bold text-purple-600">
                {snapshot.loyalty_metrics.avg_churn_risk_score.toFixed(1)}
              </div>
              <div className="text-xs text-slate-500 mt-2">/100</div>
            </div>

            {/* Churned Customers */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-violet-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Kaybolan Müşteriler</div>
              <div className="text-3xl font-bold text-violet-600">
                {snapshot.loyalty_metrics.churned_customers.toLocaleString('tr-TR')}
              </div>
              <div className="text-xs text-slate-500 mt-2">iptal edilmiş</div>
            </div>

            {/* Email Open Rate */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-indigo-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Email Açılma Oranı</div>
              <div className="text-3xl font-bold text-indigo-600">
                {snapshot.loyalty_metrics.avg_email_open_rate.toFixed(1)}%
              </div>
              <div className="text-xs text-slate-500 mt-2">açılan</div>
            </div>

            {/* Product Reviews */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-pink-500 hover:shadow-lg transition">
              <div className="text-sm font-semibold text-slate-600 mb-2">Ort. Ürün İncelemeleri</div>
              <div className="text-3xl font-bold text-pink-600">
                {snapshot.loyalty_metrics.avg_product_reviews.toFixed(1)}
              </div>
              <div className="text-xs text-slate-500 mt-2">/müşteri</div>
            </div>
          </div>
        </div>

        {/* Segment Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* By Country */}
          <div>
            <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center">
              <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full mr-2 text-sm">🌍</span>
              Ülkelere Göre Analiz
            </h2>
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <table className="w-full">
                <thead className="bg-red-50 border-b border-red-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-red-900">Ülke</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-red-900">Müşteri</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-red-900">Gelir</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-red-900">Kayıp Riski</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {snapshot.segment_analytics.by_country.map((seg, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">{seg.segment || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm text-right text-slate-600">{seg.customer_count.toLocaleString('tr-TR')}</td>
                      <td className="px-4 py-3 text-sm text-right text-slate-600">${seg.total_revenue.toFixed(0)}</td>
                      <td className="px-4 py-3 text-sm text-right">
                        <span className="px-2 py-1 rounded text-white text-xs font-semibold"
                          style={{ backgroundColor: seg.avg_churn_risk > 50 ? '#ef4444' : '#10b981' }}>
                          {seg.avg_churn_risk.toFixed(0)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* By Gender */}
          <div>
            <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center">
              <span className="bg-cyan-100 text-cyan-700 px-3 py-1 rounded-full mr-2 text-sm">👥</span>
              Cinsiyete Göre Analiz
            </h2>
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <table className="w-full">
                <thead className="bg-cyan-50 border-b border-cyan-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-cyan-900">Cinsiyet</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-cyan-900">Müşteri</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-cyan-900">Gelir</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-cyan-900">Kayıp Riski</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {snapshot.segment_analytics.by_gender.map((seg, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">{seg.segment || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm text-right text-slate-600">{seg.customer_count.toLocaleString('tr-TR')}</td>
                      <td className="px-4 py-3 text-sm text-right text-slate-600">${seg.total_revenue.toFixed(0)}</td>
                      <td className="px-4 py-3 text-sm text-right text-slate-600">{seg.avg_churn_risk.toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Refresh Button */}
        <div className="text-center">
          <button
            onClick={fetchSnapshot}
            className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
          >
            🔄 Yenile
          </button>
        </div>
      </div>
    </AdminLayout>
  );
}
