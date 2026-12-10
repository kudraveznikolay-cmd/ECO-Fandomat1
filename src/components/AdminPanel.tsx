import React, { useState, useEffect } from 'react';

interface MachineData {
  id: number;
  location: string;
  status: 'online' | 'offline' | 'maintenance' | 'full';
  fillLevel: number;
  transactionsToday: number;
}

// === Компонент: Кольцевая диаграмма + линейный тренд ===
const WeeklyChart: React.FC = () => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const weekData = [
    { day: 'Пн', value: 45, date: '15 янв', color: '#10b981' },
    { day: 'Вт', value: 62, date: '16 янв', color: '#3b82f6' },
    { day: 'Ср', value: 38, date: '17 янв', color: '#f59e0b' },
    { day: 'Чт', value: 71, date: '18 янв', color: '#8b5cf6' },
    { day: 'Пт', value: 57, date: '19 янв', color: '#ec4899' },
    { day: 'Сб', value: 89, date: '20 янв', color: '#ef4444' },
    { day: 'Вс', value: 57, date: '21 янв', color: '#06b6d4' },
  ];

  const total = weekData.reduce((sum, d) => sum + d.value, 0);
  const max = Math.max(...weekData.map(d => d.value));
  const min = Math.min(...weekData.map(d => d.value));
  const avg = total / weekData.length;

  // Расчёт секторов для кольцевой диаграммы
  const cx = 150;
  const cy = 150;
  const outerRadius = 130;
  const innerRadius = 80;

  const getArcPath = (startAngle: number, endAngle: number, outer: number, inner: number) => {
    const startOuter = polarToCartesian(cx, cy, outer, endAngle);
    const endOuter = polarToCartesian(cx, cy, outer, startAngle);
    const startInner = polarToCartesian(cx, cy, inner, endAngle);
    const endInner = polarToCartesian(cx, cy, inner, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
    return [
      'M', startOuter.x, startOuter.y,
      'A', outer, outer, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
      'L', endInner.x, endInner.y,
      'A', inner, inner, 0, largeArcFlag, 1, startInner.x, startInner.y,
      'Z'
    ].join(' ');
  };

  const polarToCartesian = (cx: number, cy: number, r: number, angleInDegrees: number) => {
    const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
    return {
      x: cx + r * Math.cos(angleInRadians),
      y: cy + r * Math.sin(angleInRadians)
    };
  };

  // Построение секторов
  let currentAngle = 0;
  const arcs = weekData.map((item, idx) => {
    const angle = (item.value / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    const midAngle = (startAngle + endAngle) / 2;
    const labelPos = polarToCartesian(cx, cy, (outerRadius + innerRadius) / 2, midAngle);

    return {
      ...item,
      path: getArcPath(startAngle, endAngle, outerRadius, innerRadius),
      percentage: ((item.value / total) * 100).toFixed(1),
      labelX: labelPos.x,
      labelY: labelPos.y,
      idx
    };
  });

  // Линейный график тренда
  const lineChartWidth = 600;
  const lineChartHeight = 120;
  const linePadding = 40;
  const lineMaxValue = max + 10;

  const linePoints = weekData.map((item, idx) => {
    const x = linePadding + (idx * (lineChartWidth - 2 * linePadding)) / (weekData.length - 1);
    const y = lineChartHeight - linePadding - ((item.value / lineMaxValue) * (lineChartHeight - 2 * linePadding));
    return { x, y, ...item };
  });

  const linePath = linePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${linePoints[linePoints.length - 1].x} ${lineChartHeight - linePadding} L ${linePoints[0].x} ${lineChartHeight - linePadding} Z`;

  return (
    <div className="bg-gradient-to-br from-white via-green-50/30 to-blue-50/30 rounded-2xl shadow-lg border-2 border-green-100 p-8">
      {/* Заголовок */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            📊 Приёмы за неделю
          </h3>
          <p className="text-sm text-gray-500 mt-1">15 — 21 января 2024 • Распределение по дням</p>
        </div>
        <div className="flex items-center gap-2 bg-green-100 px-4 py-2 rounded-full">
          <span className="text-green-700 font-bold text-lg">{total}</span>
          <span className="text-green-600 text-sm">приёмов всего</span>
        </div>
      </div>

      {/* Основная область: диаграмма + легенда */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Кольцевая диаграмма */}
        <div className="flex justify-center items-center">
          <div className="relative">
            <svg width="300" height="300" viewBox="0 0 300 300" className="drop-shadow-lg">
              {/* Фоновый круг */}
              <circle cx={cx} cy={cy} r={outerRadius} fill="#f3f4f6" />
              
              {/* Секторы */}
              {arcs.map((arc) => (
                <g key={arc.idx}>
                  <path
                    d={arc.path}
                    fill={arc.color}
                    opacity={hoveredIndex === null || hoveredIndex === arc.idx ? 1 : 0.4}
                    stroke="white"
                    strokeWidth="2"
                    className="cursor-pointer transition-all duration-300"
                    style={{
                      transform: hoveredIndex === arc.idx ? `scale(1.05)` : 'scale(1)',
                      transformOrigin: `${cx}px ${cy}px`
                    }}
                    onMouseEnter={() => setHoveredIndex(arc.idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  />
                  {/* Процент внутри сектора (если достаточно большой) */}
                  {parseFloat(arc.percentage) > 8 && (
                    <text
                      x={arc.labelX}
                      y={arc.labelY}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="text-xs font-bold pointer-events-none"
                      fill="white"
                    >
                      {arc.percentage}%
                    </text>
                  )}
                </g>
              ))}

              {/* Центральный круг */}
              <circle cx={cx} cy={cy} r={innerRadius} fill="white" />
              
              {/* Центральная статистика */}
              {hoveredIndex !== null ? (
                <>
                  <text x={cx} y={cy - 15} textAnchor="middle" className="text-3xl font-bold" fill={arcs[hoveredIndex].color}>
                    {arcs[hoveredIndex].value}
                  </text>
                  <text x={cx} y={cy + 5} textAnchor="middle" className="text-sm" fill="#6b7280">
                    {arcs[hoveredIndex].day}, {arcs[hoveredIndex].date}
                  </text>
                  <text x={cx} y={cy + 25} textAnchor="middle" className="text-xs" fill="#9ca3af">
                    {arcs[hoveredIndex].percentage}% от недели
                  </text>
                </>
              ) : (
                <>
                  <text x={cx} y={cy - 10} textAnchor="middle" className="text-4xl font-bold" fill="#059669">
                    {total}
                  </text>
                  <text x={cx} y={cy + 15} textAnchor="middle" className="text-sm" fill="#6b7280">
                    приёмов
                  </text>
                  <text x={cx} y={cy + 35} textAnchor="middle" className="text-xs" fill="#9ca3af">
                    за неделю
                  </text>
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Легенда + детализация */}
        <div className="space-y-3">
          <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
            <span className="text-lg">📋</span> Детализация по дням
          </h4>
          {arcs.map((arc) => {
            const isMax = arc.value === max;
            const isMin = arc.value === min;
            return (
              <div
                key={arc.idx}
                className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-200 cursor-pointer ${
                  hoveredIndex === arc.idx
                    ? 'bg-white shadow-md scale-[1.02]'
                    : 'bg-white/60 hover:bg-white hover:shadow-sm'
                }`}
                onMouseEnter={() => setHoveredIndex(arc.idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <div
                  className="w-4 h-4 rounded-full flex-shrink-0 shadow-sm"
                  style={{ backgroundColor: arc.color }}
                ></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-800">{arc.day}</span>
                    <span className="text-xs text-gray-400">{arc.date}</span>
                    {isMax && <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">⭐ Макс</span>}
                    {isMin && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">📉 Мин</span>}
                  </div>
                  {/* Мини-барчарт */}
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${(arc.value / max) * 100}%`,
                          backgroundColor: arc.color
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-lg font-bold" style={{ color: arc.color }}>{arc.value}</div>
                  <div className="text-xs text-gray-500">{arc.percentage}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Линейный график тренда */}
      <div className="mt-8 pt-8 border-t-2 border-green-100">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-gray-700 flex items-center gap-2">
            <span className="text-lg">📈</span> Динамика приёмов
          </h4>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-gradient-to-r from-green-500 to-blue-500"></div>
              <span className="text-gray-600">Тренд</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 border-t-2 border-dashed border-orange-500"></div>
              <span className="text-gray-600">Среднее ({avg.toFixed(1)})</span>
            </div>
          </div>
        </div>

        <div className="relative">
          <svg width="100%" viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`} className="overflow-visible">
            {/* Горизонтальные линии сетки */}
            {[0, 1, 2, 3].map((i) => {
              const y = linePadding + (i * (lineChartHeight - 2 * linePadding)) / 3;
              const value = Math.round(lineMaxValue - (i * lineMaxValue) / 3);
              return (
                <g key={i}>
                  <line
                    x1={linePadding}
                    y1={y}
                    x2={lineChartWidth - linePadding}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeWidth="1"
                  />
                  <text x={linePadding - 8} y={y + 4} textAnchor="end" className="text-xs" fill="#9ca3af">
                    {value}
                  </text>
                </g>
              );
            })}

            {/* Линия среднего */}
            <line
              x1={linePadding}
              y1={lineChartHeight - linePadding - ((avg / lineMaxValue) * (lineChartHeight - 2 * linePadding))}
              x2={lineChartWidth - linePadding}
              y2={lineChartHeight - linePadding - ((avg / lineMaxValue) * (lineChartHeight - 2 * linePadding))}
              stroke="#f97316"
              strokeWidth="2"
              strokeDasharray="6 4"
              opacity="0.7"
            />

            {/* Область под линией */}
            <path d={areaPath} fill="url(#areaGradient)" opacity="0.3" />

            {/* Градиент для области */}
            <defs>
              <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>

            {/* Основная линия */}
            <path
              d={linePath}
              fill="none"
              stroke="url(#lineGradient)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Точки и подписи */}
            {linePoints.map((point, i) => (
              <g key={i}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="6"
                  fill="white"
                  stroke={point.color}
                  strokeWidth="3"
                  className="transition-all duration-200"
                />
                <text
                  x={point.x}
                  y={point.y - 15}
                  textAnchor="middle"
                  className="text-xs font-bold"
                  fill={point.color}
                >
                  {point.value}
                </text>
                <text
                  x={point.x}
                  y={lineChartHeight - 10}
                  textAnchor="middle"
                  className="text-xs"
                  fill="#6b7280"
                >
                  {point.day}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Итоговая статистика */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-8 border-t-2 border-green-100">
        <div className="bg-white rounded-xl p-4 shadow-md hover:shadow-lg transition-shadow text-center">
          <div className="text-3xl mb-1">📊</div>
          <div className="text-2xl font-bold text-green-600">{total}</div>
          <div className="text-xs text-gray-500 mt-1">Всего приёмов</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-md hover:shadow-lg transition-shadow text-center">
          <div className="text-3xl mb-1">📈</div>
          <div className="text-2xl font-bold text-blue-600">{avg.toFixed(1)}</div>
          <div className="text-xs text-gray-500 mt-1">Среднее в день</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-md hover:shadow-lg transition-shadow text-center">
          <div className="text-3xl mb-1">⭐</div>
          <div className="text-2xl font-bold text-red-600">{max}</div>
          <div className="text-xs text-gray-500 mt-1">Максимум (Сб)</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-md hover:shadow-lg transition-shadow text-center">
          <div className="text-3xl mb-1">📉</div>
          <div className="text-2xl font-bold text-amber-600">{min}</div>
          <div className="text-xs text-gray-500 mt-1">Минимум (Ср)</div>
        </div>
      </div>
    </div>
  );
};

const AdminPanel: React.FC = () => {
  const [machines, setMachines] = useState<MachineData[]>([
    { id: 1, location: 'Евроопт, пр-т Дзержинского 134, Минск', status: 'online', fillLevel: 23.5, transactionsToday: 12 },
    { id: 2, location: 'Корона, ул. Маяковского 1, Брест', status: 'online', fillLevel: 67.2, transactionsToday: 8 },
    { id: 3, location: 'Санта, ул. Советская 97, Гомель', status: 'maintenance', fillLevel: 95.0, transactionsToday: 0 },
    { id: 4, location: 'Гиппо, пр-т Космонавтов 2, Витебск', status: 'online', fillLevel: 45.8, transactionsToday: 15 },
    { id: 5, location: 'Соседи, ул. Ленинградская 35, Гродно', status: 'full', fillLevel: 98.2, transactionsToday: 22 },
  ]);

  const [stats, setStats] = useState({
    totalMachines: 5,
    machinesOnline: 3,
    machinesFull: 1,
    totalTransactions: 1247,
    todayTransactions: 57,
    totalPromoIssued: 1189,
    totalPromoUsed: 834,
    averageWeight: 72.3,
  });

  // Имитация обновления данных в реальном времени
  useEffect(() => {
    const interval = setInterval(() => {
      setMachines(prev => prev.map(m => ({
        ...m,
        fillLevel: Math.min(100, Math.max(0, m.fillLevel + (Math.random() - 0.4) * 2)),
        transactionsToday: m.status === 'online' 
          ? m.transactionsToday + (Math.random() > 0.7 ? 1 : 0)
          : m.transactionsToday
      })));
      setStats(prev => ({
        ...prev,
        todayTransactions: prev.todayTransactions + (Math.random() > 0.7 ? 1 : 0),
      }));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const getStatusBadge = (status: string) => {
    const config: Record<string, { bg: string; text: string; label: string }> = {
      online: { bg: 'bg-green-100', text: 'text-green-800', label: '🟢 Онлайн' },
      offline: { bg: 'bg-gray-100', text: 'text-gray-800', label: '⚫ Офлайн' },
      maintenance: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '🟡 Обслуживание' },
      full: { bg: 'bg-red-100', text: 'text-red-800', label: '🔴 Заполнен' },
    };
    const c = config[status] || config.offline;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
        {c.label}
      </span>
    );
  };

  const getFillLevelColor = (level: number) => {
    if (level >= 90) return 'bg-red-500';
    if (level >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-yellow-50 to-amber-50 rounded-2xl p-6 border border-yellow-200">
        <h2 className="text-2xl font-bold text-yellow-800 mb-2 flex items-center gap-3">
          📊 Админ-панель (Дашборд)
        </h2>
        <p className="text-gray-600">
          Мониторинг состояния фандоматов в реальном времени. Данные обновляются автоматически каждые 5 секунд.
        </p>
      </div>

      {/* Карточки статистики */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-green-200">
          <div className="text-3xl font-bold text-green-600">{stats.machinesOnline}</div>
          <div className="text-sm text-gray-500">Автоматов онлайн</div>
          <div className="text-xs text-gray-400">из {stats.totalMachines} всего</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-blue-200">
          <div className="text-3xl font-bold text-blue-600">{stats.todayTransactions}</div>
          <div className="text-sm text-gray-500">Приёмов сегодня</div>
          <div className="text-xs text-gray-400">{stats.totalTransactions} всего</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-purple-200">
          <div className="text-3xl font-bold text-purple-600">{stats.totalPromoIssued}</div>
          <div className="text-sm text-gray-500">Промокодов выдано</div>
          <div className="text-xs text-gray-400">{stats.totalPromoUsed} использовано</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-orange-200">
          <div className="text-3xl font-bold text-orange-600">{stats.averageWeight}г</div>
          <div className="text-sm text-gray-500">Средний вес</div>
          <div className="text-xs text-gray-400">принятой упаковки</div>
        </div>
      </div>

      {/* Таблица автоматов */}
      <div className="bg-white rounded-2xl shadow-md border overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800">🏭 Состояние автоматов</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Локация</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Статус</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Заполненность</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Приёмов сегодня</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {machines.map((machine) => (
                <tr key={machine.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-sm font-mono text-gray-600">#{machine.id}</td>
                  <td className="px-4 py-3 text-sm text-gray-800">{machine.location}</td>
                  <td className="px-4 py-3">{getStatusBadge(machine.status)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-200 rounded-full h-2.5">
                        <div
                          className={`h-2.5 rounded-full transition-all duration-1000 ${getFillLevelColor(machine.fillLevel)}`}
                          style={{ width: `${Math.min(100, machine.fillLevel)}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-500">{machine.fillLevel.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-gray-700">{machine.transactionsToday}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Торговые сети-партнёры */}
      <div className="bg-white rounded-2xl shadow-md border overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800">🇧🇾 Торговые сети-партнёры (Республика Беларусь)</h3>
          <p className="text-sm text-gray-500 mt-1">Фандоматы установлены в магазинах ведущих розничных сетей страны</p>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { name: 'Евроопт', type: 'Гипермаркет', machines: 12, cities: 'Минск, Брест, Гомель, Гродно, Витебск, Могилёв', color: 'bg-red-50 border-red-200' },
            { name: 'Корона', type: 'Гипермаркет', machines: 5, cities: 'Минск, Брест, Гродно, Витебск', color: 'bg-blue-50 border-blue-200' },
            { name: 'Санта', type: 'Супермаркет', machines: 8, cities: 'Минск, Гомель, Брест, Могилёв', color: 'bg-green-50 border-green-200' },
            { name: 'Гиппо', type: 'Гипермаркет', machines: 4, cities: 'Витебск, Орша, Полоцк, Новополоцк', color: 'bg-purple-50 border-purple-200' },
            { name: 'Соседи', type: 'Магазин у дома', machines: 15, cities: 'Гродно, Лида, Сморгонь, Ошмяны', color: 'bg-yellow-50 border-yellow-200' },
            { name: 'Алми', type: 'Супермаркет', machines: 3, cities: 'Минск, Борисов, Солигорск', color: 'bg-orange-50 border-orange-200' },
          ].map((network) => (
            <div key={network.name} className={`${network.color} border rounded-xl p-4`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-gray-800 text-lg">{network.name}</span>
                <span className="bg-white/70 px-2 py-0.5 rounded-full text-xs font-semibold text-gray-700">
                  {network.machines} автом.
                </span>
              </div>
              <div className="text-xs text-gray-600 mb-1">📦 {network.type}</div>
              <div className="text-xs text-gray-500">📍 {network.cities}</div>
            </div>
          ))}
        </div>
        <div className="px-6 py-3 bg-gray-50 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Всего автоматов в сетях:</span>
            <span className="font-bold text-gray-800">47 фандоматов</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-1">
            <span className="text-gray-600">Покрытие областей:</span>
            <span className="font-bold text-gray-800">6 из 6 областей + г. Минск</span>
          </div>
        </div>
      </div>

      {/* Последние транзакции */}
      <div className="bg-white rounded-2xl shadow-md border overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800">📋 Последние транзакции</h3>
        </div>
        <div className="p-4 space-y-2">
          {[
            { id: 1247, machine: 1, barcode: '4810123400015', weight: 82.3, time: '14:32:05', promo: 'ECO-K7M9P2' },
            { id: 1246, machine: 4, barcode: '4810234500022', weight: 76.1, time: '14:28:41', promo: 'ECO-A3B8N5' },
            { id: 1245, machine: 1, barcode: '4810345600039', weight: 53.7, time: '14:25:18', promo: 'ECO-Q9W4R7' },
            { id: 1244, machine: 5, barcode: '4810456700046', weight: 84.2, time: '14:22:03', promo: 'ECO-L2X6T8' },
            { id: 1243, machine: 2, barcode: '4810567800053', weight: 79.5, time: '14:18:55', promo: 'ECO-M5Y1V3' },
          ].map((tx) => (
            <div key={tx.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-4">
                <span className="text-xs font-mono text-gray-400">#{tx.id}</span>
                <span className="text-sm text-gray-700">🏭 #{tx.machine}</span>
                <span className="text-sm font-mono text-gray-600">{tx.barcode}</span>
                <span className="text-sm text-gray-500">⚖️ {tx.weight}г</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-mono text-green-600 bg-green-50 px-2 py-0.5 rounded">{tx.promo}</span>
                <span className="text-xs text-gray-400">{tx.time}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Диаграмма приёмов за неделю */}
      <WeeklyChart />

      {/* API Response пример */}
      <div className="bg-gray-900 rounded-2xl p-6 text-sm font-mono">
        <div className="text-gray-400 mb-2">GET /api/v1/admin/stats — Пример ответа:</div>
        <pre className="text-green-300 overflow-x-auto">
{`{
  "total_machines": 5,
  "machines_online": 3,
  "machines_full": 1,
  "total_transactions": 1247,
  "today_transactions": 57,
  "total_promo_issued": 1189,
  "total_promo_used": 834,
  "average_weight_g": 72.3,
  "machine_details": [
    {
      "id": 1,
      "location": "ТЦ \\"Мега\\", вход №3",
      "status": "online",
      "fill_level": 23.5,
      "transactions_today": 12
    },
    ...
  ]
}`}
        </pre>
      </div>
    </div>
  );
};

export default AdminPanel;
