import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import AdminLayout from '../../components/AdminLayout';

export default function AdminSegments() {
  const navigate = useNavigate();
  const [segments, setSegments] = useState([]);
  const [demographics, setDemographics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('segments');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [segRes, demRes] = await Promise.all([
        axios.get('/api/admin/segments/analytics'),
        axios.get('/api/admin/segments/demographic'),
      ]);
      
      setSegments(segRes.data.segments || []);
      setDemographics(demRes.data);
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
            <p className="mt-4 text-slate-600">Segmentasyon verileri yükleniyor...</p>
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
          <button onClick={fetchData} className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">
            Tekrar Dene
          </button>
        </div>
      </AdminLayout>
    );
  }

  const getCategoryColor = (category) => {
    const colors = {
      'High-Value': 'bg-green-50 border-green-200',
      'At-Risk': 'bg-red-50 border-red-200',
      'Growth': 'bg-blue-50 border-blue-200',
      'Maintenance': 'bg-yellow-50 border-yellow-200',
      'Inactive': 'bg-slate-50 border-slate-200',
    };
    return colors[category] || 'bg-white border-slate-200';
  };

  const getCategoryTextColor = (category) => {
    const colors = {
      'High-Value': 'text-green-900',
      'At-Risk': 'text-red-900',
      'Growth': 'text-blue-900',
      'Maintenance': 'text-yellow-900',
      'Inactive': 'text-slate-900',
    };
    return colors[category] || 'text-slate-900';
  };

  const getCategoryBadgeColor = (category) => {
    const colors = {
      'High-Value': 'bg-green-100 text-green-800',
      'At-Risk': 'bg-red-100 text-red-800',
      'Growth': 'bg-blue-100 text-blue-800',
      'Maintenance': 'bg-yellow-100 text-yellow-800',
      'Inactive': 'bg-slate-100 text-slate-800',
    };
    return colors[category] || 'bg-slate-100 text-slate-800';
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">Müşteri Segmentasyonu</h1>
            <p className="text-slate-600 mt-2">
              {segments.reduce((sum, s) => sum + s.customer_count, 0).toLocaleString('tr-TR')} müşteri | 
              {segments.length} segment
            </p>
          </div>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Dashboard'a Geri Dön
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('segments')}
            className={`px-6 py-3 font-semibold transition ${
              activeTab === 'segments'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📊 Segment Analizi
          </button>
          <button
            onClick={() => setActiveTab('demographics')}
            className={`px-6 py-3 font-semibold transition ${
              activeTab === 'demographics'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            👥 Demografik Analiz
          </button>
        </div>

        {/* Segment Analytics Tab */}
        {activeTab === 'segments' && (
          <div className="space-y-6">
            {/* Segment Cards */}
            <div className="grid grid-cols-1 gap-6">
              {segments.map((seg, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg shadow-md p-6 border-l-4 ${getCategoryColor(
                    seg.segment_category
                  )} border ${getCategoryColor(seg.segment_category).split(' ')[1]}`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className={`text-xl font-bold ${getCategoryTextColor(seg.segment_category)}`}>
                        {seg.segment_name}
                      </h3>
                      <span className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-semibold ${getCategoryBadgeColor(seg.segment_category)}`}>
                        {seg.segment_category}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-slate-900">
                        {seg.customer_count.toLocaleString('tr-TR')}
                      </div>
                      <div className="text-sm text-slate-600">
                        {((seg.customer_count / segments.reduce((sum, s) => sum + s.customer_count, 0)) * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-current border-opacity-20">
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Ort. Satın Alma</div>
                      <div className="text-lg font-bold text-slate-900">
                        {seg.avg_total_purchases.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Ort. Kayıp Riski</div>
                      <div className={`text-lg font-bold ${
                        seg.avg_churn_risk > 50 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {seg.avg_churn_risk.toFixed(0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Email Açılma</div>
                      <div className="text-lg font-bold text-slate-900">
                        {seg.avg_email_open_rate.toFixed(1)}%
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs font-semibold text-slate-600 mb-1">Toplam Gelir</div>
                      <div className="text-lg font-bold text-slate-900">
                        ${seg.total_segment_revenue.toLocaleString('tr-TR', {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs font-semibold text-slate-600 mb-1">Ort. Login Sıklığı</div>
                      <div className="text-lg font-bold text-slate-900">
                        {seg.avg_login_frequency.toFixed(2)}/hafta
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary Table */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-indigo-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Segment</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-slate-900">Müşteri</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-slate-900">Ort. Satın Alma</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-slate-900">Toplam Gelir</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-slate-900">Kayıp Riski</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {segments.map((seg, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-sm font-medium text-slate-900">{seg.segment_name}</td>
                      <td className="px-6 py-4 text-sm text-right text-slate-600">
                        {seg.customer_count.toLocaleString('tr-TR')}
                      </td>
                      <td className="px-6 py-4 text-sm text-right text-slate-600">
                        {seg.avg_total_purchases.toFixed(1)}
                      </td>
                      <td className="px-6 py-4 text-sm text-right text-slate-600">
                        ${seg.total_segment_revenue.toLocaleString('tr-TR', {
                          maximumFractionDigits: 0,
                        })}
                      </td>
                      <td className="px-6 py-4 text-sm text-right">
                        <span className={`px-3 py-1 rounded text-white text-xs font-semibold`}
                          style={{
                            backgroundColor:
                              seg.avg_churn_risk > 70 ? '#ef4444' :
                              seg.avg_churn_risk > 40 ? '#f59e0b' : '#10b981'
                          }}>
                          {seg.avg_churn_risk.toFixed(0)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Demographics Tab */}
        {activeTab === 'demographics' && demographics && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Age Groups */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">📅 Yaş Grupları</h2>
              <div className="space-y-4">
                {demographics.age_groups?.map((group, idx) => (
                  <div key={idx} className="p-3 bg-blue-50 rounded border border-blue-200">
                    <div className="font-semibold text-blue-900">{group.group}</div>
                    <div className="text-sm text-blue-700 mt-1">
                      👥 {group.customer_count.toLocaleString('tr-TR')} kişi
                    </div>
                    <div className="text-sm text-blue-700">
                      💰 Ort. Satın Alma: {group.avg_total_purchases.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Genders */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">⚧️ Cinsiyet</h2>
              <div className="space-y-4">
                {demographics.genders?.map((gender, idx) => (
                  <div key={idx} className="p-3 bg-purple-50 rounded border border-purple-200">
                    <div className="font-semibold text-purple-900">{gender.gender || 'Bilinmiyor'}</div>
                    <div className="text-sm text-purple-700 mt-1">
                      👥 {gender.customer_count.toLocaleString('tr-TR')} kişi
                    </div>
                    <div className="text-sm text-purple-700">
                      💰 Ort. Satın Alma: {gender.avg_total_purchases.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Countries */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">🌍 En Çok Müşteri Olan Ülkeler</h2>
              <div className="space-y-4">
                {demographics.top_countries?.map((country, idx) => (
                  <div key={idx} className="p-3 bg-green-50 rounded border border-green-200">
                    <div className="font-semibold text-green-900">{country.country || 'Bilinmiyor'}</div>
                    <div className="text-sm text-green-700 mt-1">
                      👥 {country.customer_count.toLocaleString('tr-TR')} kişi
                    </div>
                    <div className="text-sm text-green-700">
                      💰 Ort. Satın Alma: {country.avg_total_purchases.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Refresh Button */}
        <div className="text-center mt-8">
          <button
            onClick={fetchData}
            className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
          >
            🔄 Yenile
          </button>
        </div>
      </div>
    </AdminLayout>
  );
}
