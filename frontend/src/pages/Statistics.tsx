import { useState, useEffect } from 'react';
import {
  Card, Row, Col, Select, DatePicker, Empty, Spin, Statistic
} from 'antd';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import dayjs from 'dayjs';
import { useAuth } from '../hooks/useAuth';
import { recordApi, userApi, metricApi } from '../api';
import type { User, MetricType, HealthRecord } from '../types';

const { Option } = Select;
const { RangePicker } = DatePicker;

const COLORS = ['#1677ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2'];

const StatisticsPage = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<User[]>([]);
  const [metricTypes, setMetricTypes] = useState<MetricType[]>([]);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    memberId: user?.id || '',
    metricTypeId: '',
    dateRange: [dayjs().subtract(30, 'days'), dayjs()] as [dayjs.Dayjs, dayjs.Dayjs],
  });

  useEffect(() => {
    fetchMembersAndMetrics();
  }, []);

  useEffect(() => {
    if (filters.memberId) {
      fetchRecords();
    }
  }, [filters]);

  const fetchMembersAndMetrics = async () => {
    try {
      const [membersRes, metricsRes] = await Promise.all([
        userApi.getMembers(),
        metricApi.getTypes(),
      ]);
      setMembers(membersRes.data.users);
      setMetricTypes(metricsRes.data.metricTypes);
    } catch (err) {
      console.error('获取数据失败:', err);
    }
  };

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const response = await recordApi.getRecords({
        memberId: filters.memberId,
        metricType: filters.metricTypeId || undefined,
        startDate: filters.dateRange[0].format('YYYY-MM-DD'),
        endDate: filters.dateRange[1].format('YYYY-MM-DD'),
        limit: 500,
      });
      setRecords(response.data.records);
    } catch (err) {
      console.error('获取记录失败:', err);
    } finally {
      setLoading(false);
    }
  };

  // 按日期分组的数据
  const getTrendData = () => {
    const grouped = records.reduce((acc, record) => {
      const date = dayjs(record.recordedAt).format('MM-DD');
      if (!acc[date]) acc[date] = {};
      if (!acc[date][record.metricName]) {
        acc[date][record.metricName] = { value: record.value, unit: record.unit };
      }
      return acc;
    }, {} as Record<string, Record<string, { value: number; unit: string }>>);

    return Object.entries(grouped).map(([date, metrics]) => ({
      date,
      ...Object.fromEntries(
        Object.entries(metrics).map(([name, { value }]) => [name, value])
      ),
    }));
  };

  // 按指标类型统计
  const getMetricDistribution = () => {
    const distribution = records.reduce((acc, record) => {
      const name = record.metricName;
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(distribution).map(([name, count]) => ({
      name,
      value: count,
    }));
  };

  // 获取可用的指标名称（用于图表）
  const getAvailableMetrics = () => {
    const metrics = new Set(records.map((r) => r.metricName));
    return Array.from(metrics).slice(0, 5); // 最多显示5条线
  };

  const trendData = getTrendData();
  const distributionData = getMetricDistribution();
  const availableMetrics = getAvailableMetrics();
  const selectedMember = members.find((m) => m.id === filters.memberId);

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>健康数据分析</h2>

      {/* 筛选栏 */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={16} align="middle">
          <Col xs={24} sm={8}>
            <Select
              placeholder="选择成员"
              style={{ width: '100%' }}
              value={filters.memberId}
              onChange={(value) => setFilters({ ...filters, memberId: value })}
            >
              {members.map((member) => (
                <Option key={member.id} value={member.id}>
                  {member.name}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={8}>
            <Select
              placeholder="筛选指标（可选）"
              style={{ width: '100%' }}
              allowClear
              value={filters.metricTypeId}
              onChange={(value) => setFilters({ ...filters, metricTypeId: value })}
            >
              {metricTypes.map((metric) => (
                <Option key={metric.id} value={metric.id}>
                  {metric.icon} {metric.name}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={8}>
            <RangePicker
              style={{ width: '100%' }}
              value={filters.dateRange}
              onChange={(dates) => {
                if (dates) {
                  setFilters({ ...filters, dateRange: dates as [dayjs.Dayjs, dayjs.Dayjs] });
                }
              }}
            />
          </Col>
        </Row>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      ) : records.length === 0 ? (
        <Empty description="该时间段内没有数据" />
      ) : (
        <>
          {/* 统计卡片 */}
          <Row gutter={16} style={{ marginBottom: 24 }}>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="记录总数"
                  value={records.length}
                  suffix="条"
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="监测指标种类"
                  value={new Set(records.map((r) => r.metricTypeId)).size}
                  suffix="项"
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="时间跨度"
                  value={filters.dateRange[1].diff(filters.dateRange[0], 'days')}
                  suffix="天"
                />
              </Card>
            </Col>
          </Row>

          {/* 趋势图 */}
          {trendData.length > 1 && availableMetrics.length > 0 && (
            <Card
              title={`${selectedMember?.name || ''} - 健康指标趋势`}
              style={{ marginBottom: 24 }}
            >
              <div style={{ height: 400 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    {availableMetrics.map((metric, index) => (
                      <Line
                        key={metric}
                        type="monotone"
                        dataKey={metric}
                        stroke={COLORS[index % COLORS.length]}
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        connectNulls
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* 分布图 */}
          <Row gutter={16}>
            <Col xs={24} lg={12}>
              <Card title="记录类型分布">
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={distributionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                        label
                      >
                        {distributionData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>

            <Col xs={24} lg={12}>
              <Card title="记录数量统计">
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distributionData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#1677ff" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
};

export default StatisticsPage;
