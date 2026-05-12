import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Scatter, Bar } from 'react-chartjs-2';
import AdminLayout from '../../components/AdminLayout';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const defaultFilters = { country: '', gender: '', signup_quarter: '' };

const cardClassName = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5';
const chartContainerClassName = 'relative h-[280px] w-full md:h-[340px]';

const AnalyticsCard = ({ title, children }) => (
  <section className={`${cardClassName} min-h-[420px]`}>
    <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
    <div className="mt-4">{children}</div>
  </section>
);

const BoxPlotVisualization = ({ analysis }) => {
  const groups = useMemo(() => [analysis?.groups?.['0'], analysis?.groups?.['1']].filter(Boolean), [analysis]);
  const scaleMin = analysis?.scale?.min ?? 0;
  const scaleMax = analysis?.scale?.max ?? 100;
  const width = 1000;
  const height = 360;
  const padding = { top: 20, right: 30, bottom: 60, left: 70 };
  const plotHeight = height - padding.top - padding.bottom;
  const range = scaleMax - scaleMin || 1;

  const y = (value) => padding.top + (1 - (value - scaleMin) / range) * plotHeight;
  const centers = [320, 720];
  const ticks = [0, 20, 40, 60, 80, 100];

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[360px] w-full">
        {ticks.map((tick) => {
          const py = y(tick);
          return (
            <g key={tick}>
              <line x1={padding.left} x2={width - padding.right} y1={py} y2={py} stroke="rgba(148, 163, 184, 0.25)" strokeDasharray="4 4" />
              <text x={18} y={py + 4} fontSize="12" fill="#64748b">
                {tick}%
              </text>
            </g>
          );
        })}

        <text x={width / 2} y={height - 12} textAnchor="middle" fontSize="13" fill="#475569">
          Cart Abandonment Rate
        </text>

        <text x={20} y={height / 2} transform={`rotate(-90 20 ${height / 2})`} textAnchor="middle" fontSize="13" fill="#475569">
          Value
        </text>

        {groups.map((group, index) => {
          const stats = group?.box_stats || {};
          const points = group?.points || [];
          const center = centers[index] || centers[0];
          const boxWidth = 92;
          const whiskerWidth = 54;
          const boxTop = y(stats.q3 ?? 0);
          const boxBottom = y(stats.q1 ?? 0);
          const whiskerTop = y(stats.whisker_max ?? stats.max ?? 0);
          const whiskerBottom = y(stats.whisker_min ?? stats.min ?? 0);
          const medianY = y(stats.median ?? 0);

          return (
            <g key={group.label}>
              <line x1={center} x2={center} y1={whiskerTop} y2={whiskerBottom} stroke={group.color} strokeWidth="3" />
              <line x1={center - whiskerWidth / 2} x2={center + whiskerWidth / 2} y1={whiskerTop} y2={whiskerTop} stroke={group.color} strokeWidth="3" />
              <line x1={center - whiskerWidth / 2} x2={center + whiskerWidth / 2} y1={whiskerBottom} y2={whiskerBottom} stroke={group.color} strokeWidth="3" />
              <rect
                x={center - boxWidth / 2}
                y={Math.min(boxTop, boxBottom)}
                width={boxWidth}
                height={Math.max(4, Math.abs(boxBottom - boxTop))}
                rx="10"
                fill={group.color}
                fillOpacity="0.18"
                stroke={group.color}
                strokeWidth="2"
              />
              <line x1={center - boxWidth / 2} x2={center + boxWidth / 2} y1={medianY} y2={medianY} stroke={group.color} strokeWidth="3" />

              {points.map((point, pointIndex) => (
                <circle
                  key={point.customer_id}
                  cx={center + (point.jitter_x || 0) * 220 + ((pointIndex % 3) - 1) * 2}
                  cy={y(point.cart_abandonment_rate ?? 0)}
                  r="3.6"
                  fill={group.color}
                  fillOpacity="0.35"
                >
                  <title>{`${point.name}: ${Number(point.cart_abandonment_rate || 0).toFixed(2)}%`}</title>
                </circle>
              ))}

              {(stats.outliers || []).map((value, outlierIndex) => (
                <circle
                  key={`${group.label}-${outlierIndex}`}
                  cx={center + ((outlierIndex % 5) - 2) * 6}
                  cy={y(value)}
                  r="4.5"
                  fill="#0f172a"
                >
                  <title>{`Outlier: ${Number(value).toFixed(2)}%`}</title>
                </circle>
              ))}

              <text x={center} y={height - 30} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
                {group.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const AnalyticsWidgets = () => {
  const [filters, setFilters] = useState(defaultFilters);
  const [filterOptions, setFilterOptions] = useState({ countries: [], genders: [], signup_quarters: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [discountAnalysis, setDiscountAnalysis] = useState(null);
  const [ltvAnalysis, setLtvAnalysis] = useState(null);
  const [sessionAnalysis, setSessionAnalysis] = useState(null);
  const [supportAnalysis, setSupportAnalysis] = useState(null);

  const queryParams = useMemo(() => {
    const params = {};
    if (filters.country) params.country = filters.country;
    if (filters.gender) params.gender = filters.gender;
    if (filters.signup_quarter) params.signup_quarter = filters.signup_quarter;
    return params;
  }, [filters]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');

        const [filterRes, discountRes, ltvRes, sessionRes, supportRes] = await Promise.all([
          axios.get('/api/admin/analytics/filters'),
          axios.get('/api/admin/analytics/discount-impact', { params: queryParams }),
          axios.get('/api/admin/analytics/ltv-membership', { params: queryParams }),
          axios.get('/api/admin/analytics/session-purchase-gap', { params: queryParams }),
          axios.get('/api/admin/analytics/support-vs-churn', { params: queryParams }),
        ]);

        setFilterOptions(filterRes.data || { countries: [], genders: [], signup_quarters: [] });
        setDiscountAnalysis(discountRes.data || null);
        setLtvAnalysis(ltvRes.data || null);
        setSessionAnalysis(sessionRes.data || null);
        setSupportAnalysis(supportRes.data || null);
      } catch (err) {
        setError(err?.response?.data?.error || 'Analytics data could not be loaded.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [queryParams]);

  const discountScatterData = {
    datasets: [
      {
        label: 'Churned = 0',
        type: 'scatter',
        data: (discountAnalysis?.points || []).filter((p) => !p.churned).map((p) => ({
          x: Number(p.discount_usage_rate || 0),
          y: Number(p.total_purchases || 0),
          name: p.name,
          churned: false,
        })),
        pointRadius: 4,
        pointHoverRadius: 6,
        backgroundColor: 'rgba(37, 99, 235, 0.55)',
        borderColor: 'rgba(37, 99, 235, 0.9)',
      },
      {
        label: 'Churned = 1',
        type: 'scatter',
        data: (discountAnalysis?.points || []).filter((p) => p.churned).map((p) => ({
          x: Number(p.discount_usage_rate || 0),
          y: Number(p.total_purchases || 0),
          name: p.name,
          churned: true,
        })),
        pointRadius: 4,
        pointHoverRadius: 6,
        backgroundColor: 'rgba(220, 38, 38, 0.65)',
        borderColor: 'rgba(220, 38, 38, 0.95)',
      },
      {
        label: 'Discount Usage',
        type: 'line',
        data: (discountAnalysis?.line_points || []).map((p) => ({
          x: Number(p.x || 0),
          y: Number(p.y || 0),
        })),
        borderColor: 'rgba(15, 23, 42, 0.95)',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderWidth: 4,
        pointRadius: 0,
        tension: 0,
        fill: false,
        order: -10,
      },
    ],
  };

  const sessionQuadrantData = {
    datasets: [
      {
        label: 'Loyal Users',
        type: 'scatter',
        data: (sessionAnalysis?.quadrants?.top_right?.points || []).map((p) => ({
          x: Number(p.session_duration_avg || 0),
          y: Number(p.total_purchases || 0),
          name: p.name,
          quadrant: p.quadrant,
          critical: false,
        })),
        pointRadius: 4,
        backgroundColor: 'rgba(34, 197, 94, 0.65)',
        borderColor: 'rgba(34, 197, 94, 0.95)',
      },
      {
        label: 'Efficient Buyers',
        type: 'scatter',
        data: (sessionAnalysis?.quadrants?.top_left?.points || []).map((p) => ({
          x: Number(p.session_duration_avg || 0),
          y: Number(p.total_purchases || 0),
          name: p.name,
          quadrant: p.quadrant,
          critical: false,
        })),
        pointRadius: 4,
        backgroundColor: 'rgba(59, 130, 246, 0.65)',
        borderColor: 'rgba(59, 130, 246, 0.95)',
      },
      {
        label: 'Inactive Users',
        type: 'scatter',
        data: (sessionAnalysis?.quadrants?.bottom_left?.points || []).map((p) => ({
          x: Number(p.session_duration_avg || 0),
          y: Number(p.total_purchases || 0),
          name: p.name,
          quadrant: p.quadrant,
          critical: false,
        })),
        pointRadius: 4,
        backgroundColor: 'rgba(148, 163, 184, 0.55)',
        borderColor: 'rgba(148, 163, 184, 0.9)',
      },
      {
        label: 'Indecisive Users',
        type: 'scatter',
        data: (sessionAnalysis?.quadrants?.bottom_right?.points || []).map((p) => ({
          x: Number(p.session_duration_avg || 0),
          y: Number(p.total_purchases || 0),
          name: p.name,
          quadrant: p.quadrant,
          critical: true,
        })),
        pointRadius: 5,
        backgroundColor: 'rgba(239, 68, 68, 0.8)',
        borderColor: 'rgba(239, 68, 68, 1)',
      },
      {
        label: 'Mean Session Duration',
        type: 'line',
        data: [
          { x: Number(sessionAnalysis?.means?.session_duration_avg || 0), y: Number(sessionAnalysis?.bounds?.min_y || 0) },
          { x: Number(sessionAnalysis?.means?.session_duration_avg || 0), y: Number(sessionAnalysis?.bounds?.max_y || 0) },
        ],
        borderColor: 'rgba(15, 23, 42, 0.8)',
        borderDash: [8, 6],
        pointRadius: 0,
        tension: 0,
        fill: false,
      },
      {
        label: 'Mean Total Purchases',
        type: 'line',
        data: [
          { x: Number(sessionAnalysis?.bounds?.min_x || 0), y: Number(sessionAnalysis?.means?.total_purchases || 0) },
          { x: Number(sessionAnalysis?.bounds?.max_x || 0), y: Number(sessionAnalysis?.means?.total_purchases || 0) },
        ],
        borderColor: 'rgba(15, 23, 42, 0.8)',
        borderDash: [8, 6],
        pointRadius: 0,
        tension: 0,
        fill: false,
      },
    ],
  };

  const hasAnyData = [discountAnalysis, ltvAnalysis, sessionAnalysis, supportAnalysis].some((item) => item?.points?.length > 0);

  const ltvScatterData = {
    datasets: [
      {
        label: 'Churned = 0',
        type: 'scatter',
        data: (ltvAnalysis?.points || []).filter((p) => !p.churned).map((p) => ({
          x: Number(p.membership_years || 0),
          y: Number(p.lifetime_value || 0),
          name: p.name,
          churned: false,
        })),
        pointRadius: 4,
        pointHoverRadius: 6,
        backgroundColor: 'rgba(37, 99, 235, 0.55)',
        borderColor: 'rgba(37, 99, 235, 0.9)',
      },
      {
        label: 'Churned = 1',
        type: 'scatter',
        data: (ltvAnalysis?.points || []).filter((p) => p.churned).map((p) => ({
          x: Number(p.membership_years || 0),
          y: Number(p.lifetime_value || 0),
          name: p.name,
          churned: true,
        })),
        pointRadius: 4,
        pointHoverRadius: 6,
        backgroundColor: 'rgba(220, 38, 38, 0.65)',
        borderColor: 'rgba(220, 38, 38, 0.95)',
      },
    ],
  };

  const supportRateData = {
    labels: (supportAnalysis?.buckets || []).map((b) => b.label),
    datasets: [
      {
        label: 'Churned',
        data: (supportAnalysis?.buckets || []).map((b) => Number(b.churned || 0)),
        backgroundColor: 'rgba(220, 38, 38, 0.78)',
        borderColor: 'rgba(220, 38, 38, 1)',
        borderWidth: 1,
      },
      {
        label: 'Non-Churned',
        data: (supportAnalysis?.buckets || []).map((b) => Number(b.active || 0)),
        backgroundColor: 'rgba(34, 197, 94, 0.72)',
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 1,
      },
      {
        type: 'line',
        label: 'Customer Service Calls',
        data: (supportAnalysis?.buckets || []).map((b) => Number(b.avg_customer_service_calls || 0)),
        borderColor: 'rgba(220, 38, 38, 1)',
        backgroundColor: 'rgba(220, 38, 38, 0.35)',
        yAxisID: 'y1',
        tension: 0.25,
        pointRadius: 4,
      },
    ],
  };

  return (
    <div className="space-y-6">
      <section className={cardClassName}>
        <h1 className="text-2xl font-bold text-slate-800">Advanced Analytics</h1>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <select className="rounded-xl border border-slate-300 px-3 py-2" value={filters.country} onChange={(e) => setFilters((p) => ({ ...p, country: e.target.value }))}>
            <option value="">All Countries</option>
            {(filterOptions.countries || []).map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select className="rounded-xl border border-slate-300 px-3 py-2" value={filters.gender} onChange={(e) => setFilters((p) => ({ ...p, gender: e.target.value }))}>
            <option value="">All Genders</option>
            {(filterOptions.genders || []).map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select className="rounded-xl border border-slate-300 px-3 py-2" value={filters.signup_quarter} onChange={(e) => setFilters((p) => ({ ...p, signup_quarter: e.target.value }))}>
            <option value="">All Signup Quarters</option>
            {(filterOptions.signup_quarters || []).map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
      </section>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">{error}</div>}
      {loading && <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-cyan-700">Loading analytics...</div>}

      {!loading && !error && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-2">
          <AnalyticsCard title="1) Discount Effect Analysis">
            <div className={chartContainerClassName}>
              <Scatter
                data={discountScatterData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      title: { display: true, text: 'Discount Usage Rate' },
                      suggestedMin: 0,
                      suggestedMax: 100,
                    },
                    y: {
                      title: { display: true, text: 'Total Purchases' },
                      beginAtZero: true,
                    },
                  },
                  plugins: {
                    legend: { display: true, position: 'top' },
                    tooltip: {
                      callbacks: {
                        label: (context) => {
                          const raw = context.raw || {};
                          if (context.dataset?.label === 'Regression Trend' || context.dataset?.label === 'Discount Usage') {
                            return [`Trend y = ${Number(raw?.y || 0).toFixed(2)}`];
                          }
                          return [
                            `Customer: ${raw.name || '-'}`,
                            `Discount Usage Rate: ${Number(raw.x || 0).toFixed(2)}%`,
                            `Total Purchases: ${Number(raw.y || 0).toFixed(2)}`,
                            `Churned: ${raw.churned ? 1 : 0}`,
                          ];
                        },
                      },
                    },
                  },
                }}
              />
            </div>
          </AnalyticsCard>

          <AnalyticsCard title="2) LTV vs Membership_Years">
            <div className={chartContainerClassName}>
              <Scatter
                data={ltvScatterData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      title: { display: true, text: 'Membership_Years' },
                      beginAtZero: true,
                    },
                    y: {
                      title: { display: true, text: 'Lifetime_Value' },
                      beginAtZero: true,
                    },
                  },
                  plugins: {
                    legend: { display: true, position: 'top' },
                    tooltip: {
                      callbacks: {
                        label: (context) => {
                          const raw = context.raw || {};
                          return [
                            `Customer: ${raw.name || '-'}`,
                            `Membership Years: ${Number(raw.x || 0).toFixed(2)}`,
                            `Lifetime Value: ${Number(raw.y || 0).toFixed(2)}`,
                            `Churned: ${raw.churned ? 1 : 0}`,
                          ];
                        },
                      },
                    },
                  },
                }}
              />
            </div>
          </AnalyticsCard>

          <AnalyticsCard title="3) Session vs Purchase Behavior">
            <div className={chartContainerClassName}>
              <Scatter
                data={sessionQuadrantData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      title: { display: true, text: 'Session Duration Avg' },
                      beginAtZero: true,
                      suggestedMin: 0,
                    },
                    y: {
                      title: { display: true, text: 'Total Purchases' },
                      beginAtZero: true,
                      suggestedMin: 0,
                    },
                  },
                  plugins: {
                    legend: { display: true, position: 'top' },
                    tooltip: {
                      callbacks: {
                        label: (context) => {
                          const raw = context.raw || {};
                          if (context.dataset?.label === 'Mean Session Duration' || context.dataset?.label === 'Mean Total Purchases') {
                            return [`Mean line: ${context.dataset.label}`];
                          }
                          return [
                            `Customer: ${raw.name || '-'}`,
                            `Session Duration Avg: ${Number(raw.x || 0).toFixed(2)}`,
                            `Total Purchases: ${Number(raw.y || 0).toFixed(2)}`,
                            `Quadrant: ${raw.quadrant || '-'}`,
                            raw.critical ? 'Critical segment' : 'Normal segment',
                          ];
                        },
                      },
                    },
                  },
                }}
              />
            </div>
          </AnalyticsCard>

          <AnalyticsCard title="4) Customer Service Calls vs Churn">
            <div className={chartContainerClassName}>
              <Bar
                data={supportRateData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: { title: { display: true, text: 'Call Groups' } },
                    y: {
                      beginAtZero: true,
                      title: { display: true, text: 'Customer Count' },
                    },
                    y1: {
                      beginAtZero: true,
                      position: 'right',
                      grid: { drawOnChartArea: false },
                      title: { display: true, text: 'Customer Service Calls' },
                    },
                  },
                  plugins: {
                    legend: { display: true, position: 'top' },
                    tooltip: {
                      callbacks: {
                        label: (context) => {
                          if (context.dataset?.label === 'Customer Service Calls') {
                            return `Customer Service Calls: ${Number(context.raw || 0).toFixed(2)}`;
                          }
                          return `${context.dataset?.label}: ${Number(context.raw || 0)}`;
                        },
                        afterBody: (items) => {
                          const idx = items?.[0]?.dataIndex;
                          const row = supportAnalysis?.buckets?.[idx];
                          if (!row) return [];
                          return [
                            `Total Users: ${Number(row.total || 0)}`,
                            `Churned Users: ${Number(row.churned || 0)}`,
                            `Avg Calls: ${Number(row.avg_customer_service_calls || 0).toFixed(2)}`,
                          ];
                        },
                      },
                    },
                  },
                }}
              />
            </div>
          </AnalyticsCard>
        </div>
      )}

      {!loading && !error && !hasAnyData && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-700">
          No analytics data found for the selected filters.
        </div>
      )}
    </div>
  );
};

const AdminAnalytics = () => (
  <AdminLayout>
    <AnalyticsWidgets />
  </AdminLayout>
);

export default AdminAnalytics;
