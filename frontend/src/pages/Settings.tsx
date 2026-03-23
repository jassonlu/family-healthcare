import { useState } from 'react';
import {
  Card, Form, Input, Button, message, Tabs, Divider, Descriptions
} from 'antd';
import { SaveOutlined, UserOutlined, HomeOutlined } from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { familyApi } from '../api';

const SettingsPage = () => {
  const { user, family, refreshUser } = useAuth();
  const [familyForm] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleUpdateFamily = async (values: { name: string; description?: string }) => {
    setLoading(true);
    try {
      await familyApi.updateFamily(values);
      message.success('家庭信息已更新');
      refreshUser();
    } catch (err) {
      message.error('更新失败');
    } finally {
      setLoading(false);
    }
  };

  const items = [
    {
      key: 'profile',
      label: '个人资料',
      icon: <UserOutlined />,
      children: (
        <Card title="个人资料">
          <Descriptions column={1} bordered>
            <Descriptions.Item label="姓名">{user?.name}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{user?.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="角色">
              {user?.role === 'admin' ? '家长（管理员）' : '家庭成员'}
            </Descriptions.Item>
            <Descriptions.Item label="性别">
              {user?.gender === 'male' ? '男' : user?.gender === 'female' ? '女' : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="出生日期">{user?.birthDate || '-'}</Descriptions.Item>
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
                name: family?.name,
                description: family?.description,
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

              <Form.Item
                name="description"
                label="家庭描述"
              >
                <Input.TextArea
                  rows={3}
                  placeholder="可选：添加家庭描述"
                />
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
                <Descriptions.Item label="家庭名称">
                  {family?.name}
                </Descriptions.Item>
                <Descriptions.Item label="描述">
                  {family?.description || '-'}
                </Descriptions.Item>
                <Descriptions.Item label="创建时间">
                  {family?.createdAt && new Date(family.createdAt).toLocaleDateString('zh-CN')}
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
