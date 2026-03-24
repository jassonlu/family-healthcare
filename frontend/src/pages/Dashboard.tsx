import { useState, useEffect } from 'react';
import {
  Card, Row, Col, Statistic, Button, Select, Empty, Spin, Tag
} from 'antd';
import {
  PlusOutlined, TeamOutlined, FileTextOutlined,
  RiseOutlined, CalendarOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { recordApi, userApi } from '../api';
import type { DashboardData, User } from '../types';

const { Option } = Select;

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [selectedMember, setSelectedMember] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (isAuthenticated) {
      fetchMembers();
      fetchDashboard();
    }
  }, [isAuthenticated, selectedMember]);

  const fetchMembers = async () => {
    try {
      const response = await userApi.getMembers();
      setMembers(response.data.users);
    } catch (err) {
      console.error('获取成员失败:', err);
    }
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const response = await recordApi.getDashboard(selectedMember);
      setDashboardData(response.data);
    } catch (err) {
      console.error('获取仪表板数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      basic: 'blue',
      vital: 'red',
      lab: 'orange',
      body: 'green',
      custom: 'purple',
    };
    return colors[category] || 'default';
  };

  const getCategoryName = (category: string) => {
    const names: Record<string, string> = {
      basic: '基础',
      vital: '体征',
      lab: '检验',
      body: '身体',
      custom: '自定义',
    };
    return names[category] || category;
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      {/* 顶部操作栏 */}
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <h2 style={{ margin: 0 }}>
            欢迎回来，{dashboardData?.user.name || user?.name}！
          </h2>
          <p style={{ color: '#666', margin: '8px 0 0 0' }}>
            今天也是关注健康的好日子 🌟
          </p>
        </Col>
        <Col>
          <Select
            placeholder="选择成员查看"
            style={{ width: 150, marginRight: 12 }}
            value={selectedMember}
            onChange={setSelectedMember}
            allowClear
          >
            {members.map((member) => (
              <Option key={member.id} value={member.id}>
                {member.name}
              </Option>
            ))}
          </Select>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/records/new')}
          >
            添加记录
          </Button>
        </Col>
      </Row>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="本周记录"
              value={dashboardData?.weeklyStats.recordCount || 0}
              prefix={<FileTextOutlined />}
              suffix="条"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="监测指标"
              value={dashboardData?.weeklyStats.metricTypes || 0}
              prefix={<RiseOutlined />}
              suffix="项"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="家庭成员"
              value={members.length}
              prefix={<TeamOutlined />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="最新记录"
              value={dashboardData?.latestMetrics?.[0]?.metricName || '-'}
              prefix={<CalendarOutlined />}
              suffix={dashboardData?.latestMetrics?.[0]?.value || ''}
            />
          </Card>
        </Col>
      </Row>

      {/* 最新指标 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={24}>
          <Card
            title="最新健康指标"
            extra={<Button type="link" onClick={() => navigate('/records')}>查看全部</Button>}
          >
            {dashboardData?.latestMetrics && dashboardData.latestMetrics.length > 0 ? (
              <Row gutter={[16, 16]}>
                {dashboardData.latestMetrics.map((metric) => (
                  <Col xs={12} sm={8} md={6} lg={4} key={metric.metricId}>
                    <Card
                      size="small"
                      style={{ textAlign: 'center' }}
                      bodyStyle={{ padding: 16 }}
                    >
                      <Tag
                        color={getCategoryColor(metric.category)}
                        style={{ marginBottom: 8 }}
                      >
                        {getCategoryName(metric.category)}
                      </Tag>
                      <div style={{ fontSize: 24, marginBottom: 4 }}>
                        {metric.icon}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 18 }}>
                        {metric.value} {metric.unit}
                      </div>
                      <div style={{ fontSize: 12, color: '#999' }}>
                        {metric.metricName}
                      </div>
                    </Card>
                  </Col>
                ))}
              </Row>
            ) : (
              <Empty description="暂无健康记录，快去添加第一条吧！" />
            )}
          </Card>
        </Col>
      </Row>

      {/* 体重趋势图 */}
      {dashboardData?.weightTrend && dashboardData.weightTrend.length > 1 && (
        <Row>
          <Col span={24}>
            <Card title="体重趋势（近30天）">
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dashboardData.weightTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value) =>
                        new Date(value).toLocaleDateString('zh-CN', {
                          month: 'short',
                          day: 'numeric',
                        })
                      }
                    />
                    <YAxis domain={['dataMin - 1', 'dataMax + 1']} />
                    <Tooltip
                      formatter={(value: any) => [`${value} kg`, '体重']}
                      labelFormatter={(label) =>
                        new Date(label).toLocaleDateString('zh-CN')
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#1677ff"
                      strokeWidth={2}
                      dot={{ fill: '#1677ff' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default Dashboard;
