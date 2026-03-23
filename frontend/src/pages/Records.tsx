import { useState, useEffect } from 'react';
import {
  Card, Table, Button, Space, Tag, Modal, Form,
  Input, Select, DatePicker, InputNumber, message, Popconfirm
} from 'antd';
import {
  PlusOutlined, DeleteOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAuth } from '../hooks/useAuth';
import { recordApi, userApi, metricApi } from '../api';
import type { HealthRecord, User, MetricType } from '../types';

const { Option } = Select;
const { TextArea } = Input;

const RecordsPage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [metricTypes, setMetricTypes] = useState<MetricType[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState({
    memberId: undefined as string | undefined,
    metricType: undefined as string | undefined,
  });

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [recordsRes, membersRes, metricsRes] = await Promise.all([
        recordApi.getRecords({
          memberId: filters.memberId,
          metricType: filters.metricType,
          limit: 100,
        }),
        userApi.getMembers(),
        metricApi.getTypes(),
      ]);
      setRecords(recordsRes.data.records);
      setMembers(membersRes.data.users);
      setMetricTypes(metricsRes.data.metricTypes);
    } catch (err) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecord = async (values: any) => {
    try {
      await recordApi.createRecord({
        memberId: values.memberId,
        metricTypeId: values.metricTypeId,
        value: values.value,
        unit: values.unit,
        recordedAt: values.recordedAt?.toISOString(),
        notes: values.notes,
      });
      message.success('记录添加成功');
      setModalVisible(false);
      form.resetFields();
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.error || '添加失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await recordApi.deleteRecord(id);
      message.success('记录已删除');
      fetchData();
    } catch (err) {
      message.error('删除失败');
    }
  };

  const handleMetricChange = (metricId: string) => {
    const metric = metricTypes.find((m) => m.id === metricId);
    if (metric) {
      form.setFieldValue('unit', metric.unit);
    }
  };

  const columns = [
    {
      title: '日期',
      dataIndex: 'recordedAt',
      key: 'recordedAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
      sorter: (a: HealthRecord, b: HealthRecord) =>
        dayjs(a.recordedAt).unix() - dayjs(b.recordedAt).unix(),
    },
    {
      title: '成员',
      dataIndex: 'userName',
      key: 'userName',
      render: (name: string, record: HealthRecord) => (
        <Space>
          <Tag color={record.userRole === 'admin' ? 'red' : 'blue'}>
            {record.userRole === 'admin' ? '家长' : '成员'}
          </Tag>
          {name}
        </Space>
      ),
    },
    {
      title: '指标',
      dataIndex: 'metricName',
      key: 'metricName',
      render: (name: string, record: HealthRecord) => (
        <Space>
          <span>{record.metricIcon}</span>
          <span>{name}</span>
        </Space>
      ),
    },
    {
      title: '数值',
      dataIndex: 'value',
      key: 'value',
      render: (value: number, record: HealthRecord) => (
        <span style={{ fontWeight: 600, fontSize: 16 }}>
          {value} {record.unit}
        </span>
      ),
    },
    {
      title: '备注',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: HealthRecord) => (
        <Space size="small">
          <Popconfirm
            title="确定删除这条记录吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              size="small"
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        title="健康记录"
        extra={
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchData}
            >
              刷新
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setModalVisible(true)}
            >
              添加记录
            </Button>
          </Space>
        }
      >
        {/* 筛选栏 */}
        <Space style={{ marginBottom: 16 }} wrap>
          <Select
            placeholder="筛选成员"
            style={{ width: 150 }}
            allowClear
            value={filters.memberId}
            onChange={(value) => setFilters({ ...filters, memberId: value })}
          >
            {members.map((member) => (
              <Option key={member.id} value={member.id}>
                {member.name}
              </Option>
            ))}
          </Select>

          <Select
            placeholder="筛选指标"
            style={{ width: 150 }}
            allowClear
            value={filters.metricType}
            onChange={(value) => setFilters({ ...filters, metricType: value })}
          >
            {metricTypes.map((metric) => (
              <Option key={metric.id} value={metric.id}>
                {metric.icon} {metric.name}
              </Option>
            ))}
          </Select>
        </Space>

        <Table
          columns={columns}
          dataSource={records}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {/* 添加记录弹窗 */}
      <Modal
        title="添加健康记录"
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        okText="保存"
        cancelText="取消"
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddRecord}
          initialValues={{
            recordedAt: dayjs(),
            memberId: user?.id,
          }}
        >
          <Form.Item
            name="memberId"
            label="成员"
            rules={[{ required: true, message: '请选择成员' }]}
          >
            <Select placeholder="选择成员">
              {members.map((member) => (
                <Option key={member.id} value={member.id}>
                  {member.name}
                  {member.role === 'admin' && (
                    <Tag color="red" style={{ marginLeft: 8 }}>家长</Tag>
                  )}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="metricTypeId"
            label="健康指标"
            rules={[{ required: true, message: '请选择指标' }]}
          >
            <Select
              placeholder="选择指标"
              onChange={handleMetricChange}
            >
              {metricTypes.map((metric) => (
                <Option key={metric.id} value={metric.id}>
                  {metric.icon} {metric.name} ({metric.unit})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="value"
            label="数值"
            rules={[{ required: true, message: '请输入数值' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="请输入数值"
              precision={2}
            />
          </Form.Item>

          <Form.Item
            name="unit"
            label="单位"
          >
            <Input placeholder="自动填充" />
          </Form.Item>

          <Form.Item
            name="recordedAt"
            label="记录时间"
            rules={[{ required: true, message: '请选择时间' }]}
          >
            <DatePicker
              showTime
              style={{ width: '100%' }}
              format="YYYY-MM-DD HH:mm"
            />
          </Form.Item>

          <Form.Item
            name="notes"
            label="备注"
          >
            <TextArea
              rows={3}
              placeholder="可选：添加备注信息"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default RecordsPage;
