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
  const [resetPwdModalVisible, setResetPwdModalVisible] = useState(false);
  const [resetPwdForm] = Form.useForm();
  const [resettingMemberId, setResettingMemberId] = useState<string | null>(null);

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
      username: member.username,
      gender: member.gender,
      birthday: member.birthday ? dayjs(member.birthday) : null,
      heightCm: member.heightCm,
      targetWeightKg: member.targetWeightKg,
      phone: member.phone,
      email: member.email,
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      if (modalMode === 'add') {
        await userApi.createMember({
          username: values.username,
          name: values.name,
          password: values.password,
          gender: values.gender,
          birthday: values.birthday?.format('YYYY-MM-DD'),
          heightCm: values.heightCm,
          phone: values.phone,
          email: values.email,
        });
        message.success('成员添加成功');
      } else if (editingMember) {
        await userApi.updateMember(editingMember.id, {
          name: values.name,
          gender: values.gender,
          birthday: values.birthday?.format('YYYY-MM-DD'),
          heightCm: values.heightCm,
          targetWeightKg: values.targetWeightKg,
          phone: values.phone,
          email: values.email,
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

  const handleResetPassword = (member: User) => {
    setResettingMemberId(member.id);
    resetPwdForm.resetFields();
    setResetPwdModalVisible(true);
  };

  const handleResetPasswordSubmit = async (values: { newPassword: string }) => {
    if (!resettingMemberId) return;
    try {
      await userApi.resetPassword(resettingMemberId, values.newPassword);
      message.success('密码重置成功');
      setResetPwdModalVisible(false);
      setResettingMemberId(null);
    } catch (err: any) {
      message.error(err.response?.data?.error || '重置失败');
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
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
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
      title: '身高(cm)',
      dataIndex: 'heightCm',
      key: 'heightCm',
      render: (height: number) => height || '-',
    },
    {
      title: '目标体重(kg)',
      dataIndex: 'targetWeightKg',
      key: 'targetWeightKg',
      render: (weight: number) => weight || '-',
    },
    {
      title: '加入时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: User) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          {isAdmin && record.id !== currentUser?.id && (
            <>
              <Button
                type="text"
                onClick={() => handleResetPassword(record)}
              >
                重置密码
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
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          {modalMode === 'add' && (
            <>
              <Form.Item
                name="username"
                label="用户名"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input placeholder="登录用户名" />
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
            </>
          )}

          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入姓名' }]}
          >
            <Input placeholder="成员姓名" />
          </Form.Item>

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
            name="birthday"
            label="出生日期"
          >
            <DatePicker
              style={{ width: '100%' }}
              placeholder="选择出生日期"
            />
          </Form.Item>

          <Form.Item
            name="heightCm"
            label="身高(cm)"
          >
            <Input type="number" placeholder="可选：身高厘米数" />
          </Form.Item>

          {modalMode === 'edit' && (
            <Form.Item
              name="targetWeightKg"
              label="目标体重(kg)"
            >
              <Input type="number" placeholder="可选：目标体重" />
            </Form.Item>
          )}

          <Form.Item
            name="phone"
            label="电话"
          >
            <Input placeholder="可选：联系电话" />
          </Form.Item>

          <Form.Item
            name="email"
            label="邮箱"
          >
            <Input placeholder="可选：电子邮箱" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 重置密码弹窗 */}
      <Modal
        title="重置密码"
        open={resetPwdModalVisible}
        onCancel={() => {
          setResetPwdModalVisible(false);
          setResettingMemberId(null);
          resetPwdForm.resetFields();
        }}
        onOk={() => resetPwdForm.submit()}
        okText="重置"
        cancelText="取消"
      >
        <Form
          form={resetPwdForm}
          layout="vertical"
          onFinish={handleResetPasswordSubmit}
        >
          <Form.Item
            name="newPassword"
            label="新密码"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 6, message: '密码至少6位' },
            ]}
          >
            <Input.Password placeholder="输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default MembersPage;
