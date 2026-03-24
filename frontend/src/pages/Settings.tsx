import { useState } from 'react';
import { Card, Form, Input, Button, message, Tabs, Divider, Descriptions } from 'antd';
import { SaveOutlined, UserOutlined, HomeOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { familyApi } from '../api';

const SettingsPage = () => {
  const { user, logout } = useAuth();
  const [familyForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);

  const handleUpdateFamily = async (values: { name: string }) => {
    setLoading(true);
    try {
      await familyApi.updateFamily(values);
      message.success('家庭信息已更新');
    } catch (err) {
      message.error('更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = (values: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('两次输入的新密码不一致');
      return;
    }
    setPwdLoading(true);
    // 密码修改功能待后端实现
    setTimeout(() => {
      message.success('密码修改功能即将上线');
      setPwdLoading(false);
    }, 500);
  };

  const items = [
    {
      key: 'profile',
      label: '个人资料',
      icon: <UserOutlined />,
      children: (
        <Card title="个人资料">
          <Descriptions column={1} bordered>
            <Descriptions.Item label="用户名">{user?.username}</Descriptions.Item>
            <Descriptions.Item label="姓名">{user?.name}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{user?.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="电话">{user?.phone || '-'}</Descriptions.Item>
            <Descriptions.Item label="角色">
              {user?.role === 'admin' ? '家长（管理员）' : '家庭成员'}
            </Descriptions.Item>
            <Descriptions.Item label="性别">
              {user?.gender === 'male' ? '男' : user?.gender === 'female' ? '女' : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="出生日期">{user?.birthday || '-'}</Descriptions.Item>
            <Descriptions.Item label="身高(cm)">{user?.heightCm || '-'}</Descriptions.Item>
            <Descriptions.Item label="目标体重(kg)">{user?.targetWeightKg || '-'}</Descriptions.Item>
            <Descriptions.Item label="加入时间">
              {user?.createdAt && new Date(user.createdAt).toLocaleDateString('zh-CN')}
            </Descriptions.Item>
          </Descriptions>

          <Divider />

          <p style={{ color: '#666' }}>
            💡 提示：如需修改个人资料，请前往"家庭成员"页面编辑
          </p>
        </Card>
      ),
    },
    {
      key: 'family',
      label: '家庭设置',
      icon: <HomeOutlined />,
      children: (
        <Card title="家庭信息">
          {user?.role === 'admin' ? (
            <Form
              form={familyForm}
              layout="vertical"
              initialValues={{
                name: user?.familyId ? undefined : '',
              }}
              onFinish={handleUpdateFamily}
            >
              <Form.Item
                name="name"
                label="家庭名称"
                rules={[{ required: true, message: '请输入家庭名称' }]}
              >
                <Input placeholder="如：李家、张家" />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={loading}
                >
                  保存修改
                </Button>
              </Form.Item>
            </Form>
          ) : (
            <>
              <Descriptions column={1} bordered>
                <Descriptions.Item label="家庭ID">
                  {user?.familyId}
                </Descriptions.Item>
              </Descriptions>

              <Divider />

              <p style={{ color: '#666' }}>
                💡 只有家长（管理员）可以修改家庭信息
              </p>
            </>
          )}
        </Card>
      ),
    },
    {
      key: 'security',
      label: '安全设置',
      icon: <LockOutlined />,
      children: (
        <Card title="修改密码">
          <Form
            layout="vertical"
            onFinish={handleChangePassword}
          >
            <Form.Item
              name="currentPassword"
              label="当前密码"
              rules={[{ required: true, message: '请输入当前密码' }]}
            >
              <Input.Password placeholder="输入当前密码" />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label="新密码"
              rules={[
                { required: true, message: '请输入新密码' },
                { min: 6, message: '密码至少6位' },
              ]}
            >
              <Input.Password placeholder="设置新密码" />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="确认新密码"
              rules={[{ required: true, message: '请确认新密码' }]}
            >
              <Input.Password placeholder="再次输入新密码" />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                icon={<LockOutlined />}
                loading={pwdLoading}
              >
                修改密码
              </Button>
            </Form.Item>
          </Form>

          <Divider />

          <Card type="inner" title="危险操作" style={{ borderColor: '#ff4d4f' }}>
            <Button danger onClick={logout}>
              退出登录
            </Button>
          </Card>
        </Card>
      ),
    },
  ];

  return (
    <div>
      <Tabs
        defaultActiveKey="profile"
        items={items}
        type="card"
      />
    </div>
  );
};

export default SettingsPage;
