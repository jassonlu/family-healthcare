import { useState, useEffect } from 'react';
import {
  Card, Table, Button, Space, Tag, Modal, Form,
  Input, Select, DatePicker, Avatar, message, Popconfirm
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  UserOutlined, CrownOutlined, ReloadOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAuth } from '../hooks/useAuth';
import { userApi, familyApi } from '../api';
import type { User, Family } from '../types';

const { Option } = Select;

const MembersPage = () => {
  const { user: currentUser } = useAuth();
  const [members, setMembers] = useState<User[]>([]);
  const [family, setFamily] = useState<Family | null>(null);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingMember, setEditingMember] = useState<User | null>(null);
  const [form] = Form.useForm();
  const [inviteCodeVisible, setInviteCodeVisible] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [membersRes, familyRes] = await Promise.all([
        userApi.getMembers(),
        familyApi.getFamily(),
      ]);
      setMembers(membersRes.data.users);
      setFamily(familyRes.data.family);
    } catch (err) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = currentUser?.role === 'admin';

  const handleAdd = () => {
    setModalMode('add');
    setEditingMember(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (member: User) => {
    setModalMode('edit');
    setEditingMember(member);
    form.setFieldsValue({
      name: member.name,
      email: member.email,
      role: member.role,
      gender: member.gender,
      birthDate: member.birthDate ? dayjs(member.birthDate) : null,
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      if (modalMode === 'add') {
        await userApi.createMember({
          name: values.name,
          email: values.email,
          role: values.role || 'member',
          gender: values.gender,
          birthDate: values.birthDate?.format('YYYY-MM-DD'),
          password: values.password,
        });
        message.success('成员添加成功');
      } else if (editingMember) {
        await userApi.updateMember(editingMember.id, {
          name: values.name,
          email: values.email,
          gender: values.gender,
          birthDate: values.birthDate?.format('YYYY-MM-DD'),
        });
        message.success('成员信息已更新');
      }
      setModalVisible(false);
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.error || '操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await userApi.deleteMember(id);
      message.success('成员已删除');
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.error || '删除失败');
    }
  };

  const handleRegenerateCode = async () => {
    try {
      const res = await familyApi.regenerateInviteCode();
      setFamily((prev) => prev ? { ...prev, inviteCode: res.data.inviteCode } : null);
      message.success('邀请码已重置');
    } catch (err) {
      message.error('重置失败');
    }
  };

  const columns = [
    {
      title: '头像',
      key: 'avatar',
      width: 80,
      render: (_: any, record: User) => (
        <Avatar
          size={48}
          src={record.avatar}
          icon={<UserOutlined />}
          style={{ backgroundColor: record.role === 'admin' ? '#f5222d' : '#1677ff' }}
        />
      ),
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: User) => (
        <Space>
          <span style={{ fontWeight: 600 }}>{name}</span>
          {record.id === currentUser?.id && (
            <Tag color="green">我</Tag>
          )}
        </Space>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => (
        <Tag
          color={role === 'admin' ? 'red' : 'blue'}
          icon={role === 'admin' ? <CrownOutlined /> : <UserOutlined />}
        >
          {role === 'admin' ? '家长（管理员）' : '家庭成员'}
        </Tag>
      ),
    },
    {
      title: '性别',
      dataIndex: 'gender',
      key: 'gender',
      render: (gender: string) => {
        if (gender === 'male') return <Tag color="blue">男</Tag>;
        if (gender === 'female') return <Tag color="pink">女</Tag>;
        return <span>-</span>;
      },
    },
    {
      title: '出生日期',
      dataIndex: 'birthDate',
      key: 'birthDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-',
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      render: (email: string) => email || '-',
    },
    {
      title: '加入时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: User) => (
        <Space size="small">
          {isAdmin && record.id !== currentUser?.id && (
            <>
              <Button
                type="text"
                icon={<EditOutlined />}
                onClick={() => handleEdit(record)}
              >
                编辑
              </Button>
              <Popconfirm
                title="确定删除该成员吗？"
                description="删除后该成员的所有健康记录也将被删除"
                onConfirm={() => handleDelete(record.id)}
                okText="确定"
                cancelText="取消"
              >
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                >
                  删除
                </Button>
              </Popconfirm>
            </>
          )}
          {record.id === currentUser?.id && (
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            >
              编辑
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        title={<Space>
          <span>家庭成员</span>
          {family && (
            <Tag color="purple">{family.name}</Tag>
          )}
        </Space>}
        extra={
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchData}
            >
              刷新
            </Button>
            {isAdmin && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAdd}
              >
                添加成员
              </Button>
            )}
          </Space>
        }
      >
        {/* 邀请码区域 */}
        {isAdmin && family && (
          <Card
            type="inner"
            title="家庭邀请码"
            style={{ marginBottom: 16 }}
            extra={
              <Space>
                <Button
                  type="link"
                  onClick={() => setInviteCodeVisible(!inviteCodeVisible)}
                >
                  {inviteCodeVisible ? '隐藏' : '显示'}
                </Button>
                <Button
                  type="link"
                  onClick={handleRegenerateCode}
                >
                  重置
                </Button>
              </Space>
            }
          >
            <div style={{ fontSize: 24, fontFamily: 'monospace', letterSpacing: 4 }}>
              {inviteCodeVisible ? family.inviteCode : '••••••••'}
            </div>
            <p style={{ color: '#666', marginTop: 8 }}>
              分享此邀请码给家庭成员，他们可以通过邀请码加入您的家庭
            </p>
          </Card>
        )}

        <Table
          columns={columns}
          dataSource={members}
          loading={loading}
          rowKey="id"
          pagination={false}
        />
      </Card>

      {/* 添加/编辑成员弹窗 */}
      <Modal
        title={modalMode === 'add' ? '添加家庭成员' : '编辑成员信息'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        okText="保存"
        cancelText="取消"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入姓名' }]}
          >
            <Input placeholder="成员姓名" />
          </Form.Item>

          {modalMode === 'add' && (
            <>
              <Form.Item
                name="email"
                label="邮箱"
                rules={[
                  { type: 'email', message: '请输入有效的邮箱' },
                ]}
              >
                <Input placeholder="可选：用于登录" />
              </Form.Item>

              <Form.Item
                name="password"
                label="初始密码"
                rules={[
                  { required: true, message: '请设置初始密码' },
                  { min: 6, message: '密码至少6位' },
                ]}
              >
                <Input.Password placeholder="设置登录密码" />
              </Form.Item>

              <Form.Item
                name="role"
                label="角色"
                initialValue="member"
              >
                <Select>
                  <Option value="member">家庭成员</Option>
                  <Option value="admin">家长（管理员）</Option>
                </Select>
              </Form.Item>
            </>
          )}

          <Form.Item
            name="gender"
            label="性别"
          >
            <Select allowClear placeholder="选择性别">
              <Option value="male">男</Option>
              <Option value="female">女</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="birthDate"
            label="出生日期"
          >
            <DatePicker
              style={{ width: '100%' }}
              placeholder="选择出生日期"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default MembersPage;
