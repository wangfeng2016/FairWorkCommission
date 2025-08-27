// Documents Page Component
// Documents管理页面，显示文档列表并提供上传和解析功能

import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Select,
  Tag,
  Tooltip,
  Modal,
  Form,
  message,
  Popconfirm,
  Row,
  Col,
  DatePicker,
  Typography,
  Divider,
  Badge,
  Upload,
  Progress,
  List,
  Avatar,
  Alert
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  FilterOutlined,
  ExportOutlined,
  ReloadOutlined,
  FileAddOutlined,
  UploadOutlined,
  FilePdfOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  DownloadOutlined,
  SyncOutlined,
  PlayCircleOutlined,
  AuditOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '@/store';
import { useDocuments, useDeleteDocument, useUploadDocument, useParseDocument } from '@/hooks/useApi';
import api from '@/services/api';
import { parsingPreviewApi } from '@/services/parsingPreviewApi';
import { EnhancedParsingPreviewService } from '@/services/enhancedApiService';
import type { DocumentParsingLog, DocumentQueryParams } from '@/types';
import type { ColumnsType } from 'antd/es/table';
import type { TablePaginationConfig } from 'antd/es/table/interface';
import type { UploadProps, UploadFile } from 'antd/es/upload/interface';

const { Search } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;
const { Title, Text } = Typography;
const { Dragger } = Upload;

// ============================================================================
// Upload Modal Component
// ============================================================================

interface UploadModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

const UploadModal: React.FC<UploadModalProps> = ({ visible, onCancel, onSuccess }) => {
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const uploadDocumentMutation = useUploadDocument();
  
  const handleUpload = async () => {
    try {
      const values = await form.validateFields();
      
      if (!selectedFile) {
        message.error('Please select a file to upload');
        return;
      }
      
      setUploading(true);
      
      // Create DocumentUploadFormData object instead of FormData
      const uploadData = {
        file: selectedFile,
        title: values.title || selectedFile.name || 'Uploaded Document',
        description: values.description || '',
        award_id: values.award_id || undefined
      };
      
      await uploadDocumentMutation.mutateAsync(uploadData);
      
      message.success('Document uploaded successfully');
      form.resetFields();
      setFileList([]);
      setSelectedFile(null);
      onSuccess();
      onCancel();
    } catch (error) {
      message.error('Failed to upload document');
    } finally {
      setUploading(false);
    }
  };
  
  const uploadProps: UploadProps = {
    name: 'document',
    multiple: false,
    fileList,
    beforeUpload: (file) => {
      const isPDF = file.type === 'application/pdf';
      if (!isPDF) {
        message.error('You can only upload PDF files!');
        return false;
      }
      const isLt10M = file.size / 1024 / 1024 < 10;
      if (!isLt10M) {
        message.error('File must be smaller than 10MB!');
        return false;
      }
      setFileList([file]);
      setSelectedFile(file);
      return false;
    },
    onRemove: () => {
      setFileList([]);
      setSelectedFile(null);
    }
  };
  
  return (
    <Modal
      title="Upload Document"
      open={visible}
      onCancel={onCancel}
      onOk={handleUpload}
      confirmLoading={uploading}
      width={600}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="file"
          label="Select PDF File"
          rules={[{ required: true, message: 'Please select a file' }]}
        >
          <Dragger {...uploadProps}>
            <p className="ant-upload-drag-icon">
              <FilePdfOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
            </p>
            <p className="ant-upload-text">Click or drag PDF file to this area to upload</p>
            <p className="ant-upload-hint">
              Support for single PDF file upload. File size should be less than 10MB.
            </p>
          </Dragger>
        </Form.Item>
        
        <Form.Item
          name="title"
          label="Document Title"
          rules={[{ required: true, message: 'Please enter a document title' }]}
        >
          <Input placeholder="Enter document title..." />
        </Form.Item>
        
        <Form.Item
          name="description"
          label="Description (Optional)"
        >
          <Input.TextArea
            rows={3}
            placeholder="Enter a description for this document..."
          />
        </Form.Item>
      </Form>
      
      <Alert
        message="Document Processing"
        description="After upload, the document will be automatically processed to extract awards and rules information. You can monitor the progress in the documents list."
        type="info"
        showIcon
        style={{ marginTop: 16 }}
      />
    </Modal>
  );
};

// ============================================================================
// Documents Filter Component
// ============================================================================

interface DocumentsFilterProps {
  onFilter: (filters: Partial<DocumentQueryParams>) => void;
  loading?: boolean;
}

const DocumentsFilter: React.FC<DocumentsFilterProps> = ({ onFilter, loading }) => {
  const [form] = Form.useForm();
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const handleFilter = (values: any) => {
    const filters: Partial<DocumentQueryParams> = {};
    
    if (values.search) {
      filters.search = values.search;
    }
    if (values.status) {
      filters.status = values.status;
    }
    if (values.dateRange && values.dateRange.length === 2) {
      filters.created_after = values.dateRange[0].format('YYYY-MM-DD');
      filters.created_before = values.dateRange[1].format('YYYY-MM-DD');
    }
    
    onFilter(filters);
  };
  
  const handleReset = () => {
    form.resetFields();
    onFilter({});
  };
  
  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFilter}
        initialValues={{}}
      >
        <Row gutter={[16, 8]}>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="search" style={{ marginBottom: 8 }}>
              <Search
                placeholder="Search documents..."
                allowClear
                onSearch={() => form.submit()}
                enterButton={<SearchOutlined />}
              />
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="status" style={{ marginBottom: 8 }}>
              <Select
                placeholder="Filter by status"
                allowClear
                onChange={() => form.submit()}
              >
                <Option value="pending">Pending</Option>
                <Option value="processing">Processing</Option>
                <Option value="completed">Completed</Option>
                <Option value="failed">Failed</Option>
              </Select>
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="dateRange" style={{ marginBottom: 8 }}>
              <RangePicker
                style={{ width: '100%' }}
                onChange={() => form.submit()}
                placeholder={['Start Date', 'End Date']}
              />
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Space size="small" style={{ marginBottom: 8 }}>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={() => form.submit()}
                loading={loading}
              >
                Search
              </Button>
              <Button
                icon={<ReloadOutlined />}
                onClick={handleReset}
              >
                Reset
              </Button>
            </Space>
          </Col>
        </Row>
      </Form>
    </Card>
  );
};

// ============================================================================
// Main Documents Component
// ============================================================================

const Documents: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  const deleteDocumentMutation = useDeleteDocument();
  const parseDocumentMutation = useParseDocument();
  
  // State for filters and pagination
  const [filters, setFilters] = useState<Partial<DocumentQueryParams>>({});
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  
  // Fetch documents data
  const {
    data: documentsData,
    isLoading,
    refetch
  } = useDocuments({
    ...filters,
    page: pagination.current,
    limit: pagination.pageSize
  });
  
  useEffect(() => {
    setCurrentPage('documents');
    setBreadcrumbs([{ title: 'Documents' }]);
    setPageTitle('Documents Management');
  }, [setCurrentPage, setBreadcrumbs, setPageTitle]);
  
  useEffect(() => {
    if (documentsData?.pagination) {
      setPagination(prev => ({
        ...prev,
        total: documentsData.pagination.total
      }));
    }
  }, [documentsData]);
  
  // Handle filter changes
  const handleFilter = (newFilters: Partial<DocumentQueryParams>) => {
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, current: 1 }));
  };
  
  // Handle table pagination
  const handleTableChange = (paginationConfig: TablePaginationConfig) => {
    setPagination(prev => ({
      ...prev,
      current: paginationConfig.current || 1,
      pageSize: paginationConfig.pageSize || 10
    }));
  };
  
  // Handle delete document
  const handleDelete = async (id: string) => {
    try {
      await deleteDocumentMutation.mutateAsync(parseInt(id, 10));
      message.success('Document deleted successfully');
      refetch();
    } catch (error) {
      message.error('Failed to delete document');
    }
  };

  // Handle parse document
  const handleParse = async (id: number) => {
    try {
      await parseDocumentMutation.mutateAsync(id);
      message.success('Document parsing started successfully');
      
      // Start polling for completion
      const pollInterval = setInterval(async () => {
        try {
          const response = await api.documents.getLogById(id);
          if (response.success && response.data) {
            const document = response.data;
            if (document.status === 'completed') {
              clearInterval(pollInterval);
              
              // Extract sessionToken from parsing_result metadata
              const parsingResult = document.parsing_result;
              if (parsingResult && parsingResult.sessionToken) {
                message.success('Document parsing completed! Redirecting to preview...');
                navigate(`/parsing-preview/${parsingResult.sessionToken}`);
              } else {
                message.success('Document parsing completed!');
                refetch();
              }
            } else if (document.status === 'failed') {
              clearInterval(pollInterval);
              message.error('Document parsing failed');
              refetch();
            }
          }
        } catch (error) {
          console.error('Error polling document status:', error);
        }
      }, 2000); // Poll every 2 seconds
      
      // Clear interval after 5 minutes to prevent infinite polling
      setTimeout(() => {
        clearInterval(pollInterval);
      }, 300000);
      
      refetch();
    } catch (error) {
      message.error('Failed to start document parsing');
    }
  };

  // Handle review parsing session
  const handleReview = async (documentId: number, useEnhanced: boolean = false) => {
    try {
      if (useEnhanced) {
        // Create enhanced parsing session from existing document
        message.loading('Creating enhanced parsing session...', 0);
        const response = await EnhancedParsingPreviewService.createSessionFromDocument(documentId);
        message.destroy();
        
        if (response.sessionToken) {
          message.success('Enhanced parsing session created successfully!');
          navigate(`/enhanced-parsing-preview/${response.sessionToken}`);
        } else {
          message.error('Failed to create enhanced parsing session');
        }
      } else {
        const response = await parsingPreviewApi.getSessionByDocumentId(documentId);
        if (response.success && response.data) {
          // Navigate to parsing preview page with session token
          navigate(`/parsing-preview/${response.data.session.sessionToken}`);
        } else {
          message.warning('No reviewable parsing session found for this document');
        }
      }
    } catch (error) {
      message.destroy();
      console.error('Error getting parsing session:', error);
      message.error('Failed to load parsing session for review');
    }
  };

  // Check if document has reviewable session
  const hasReviewableSession = (record: DocumentParsingLog): boolean => {
    return record.status === 'completed' && 
           record.parsing_result?.hasReviewableSession === true &&
           record.parsing_result?.sessionToken;
  };
  
  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'processing':
        return <SyncOutlined spin style={{ color: '#1890ff' }} />;
      case 'failed':
        return <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />;
      default:
        return <ClockCircleOutlined style={{ color: '#d9d9d9' }} />;
    }
  };
  
  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'processing':
        return 'processing';
      case 'failed':
        return 'error';
      default:
        return 'default';
    }
  };
  
  // Table columns configuration
  const columns: ColumnsType<DocumentParsingLog> = [
    {
      title: 'Document',
      key: 'document',
      width: 250,
      fixed: 'left',
      render: (_, record: DocumentParsingLog) => (
        <Space>
          <Avatar
            icon={<FilePdfOutlined />}
            style={{ backgroundColor: '#ff4d4f' }}
          />
          <div>
            <Button
              type="link"
              onClick={() => navigate(`/documents/${record.id}`)}
              style={{ padding: 0, fontWeight: 'bold', height: 'auto' }}
            >
              {record.file_name}
            </Button>
            <br />
            <Text type="secondary" style={{ fontSize: '12px' }}>
              Size: {record.file_size ? `${(record.file_size / 1024 / 1024).toFixed(2)} MB` : 'Unknown'}
            </Text>
          </div>
        </Space>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 150,
      render: (status: string, record: DocumentParsingLog) => (
        <Space direction="vertical" size={0}>
          <Space>
            {getStatusIcon(status)}
            <Badge
              status={getStatusColor(status) as any}
              text={status.charAt(0).toUpperCase() + status.slice(1)}
            />
          </Space>
          {record.progress !== undefined && status === 'processing' && (
            <Progress
              percent={record.progress}
              size="small"
              status="active"
              style={{ width: '100px' }}
            />
          )}
        </Space>
      )
    },
    {
      title: 'Processing Info',
      key: 'processing_info',
      width: 200,
      render: (_, record: DocumentParsingLog) => (
        <Space direction="vertical" size={0}>
          {record.parsing_result?.awards_found !== undefined && (
            <Text style={{ fontSize: '12px' }}>
              Awards: {record.parsing_result.awards_found}
            </Text>
          )}
          {record.parsing_result?.rules_extracted !== undefined && (
            <Text style={{ fontSize: '12px' }}>
              Rules: {record.parsing_result.rules_extracted}
            </Text>
          )}
          {record.parsing_result?.classifications_found !== undefined && (
            <Text style={{ fontSize: '12px' }}>
              Classifications: {record.parsing_result.classifications_found}
            </Text>
          )}
          {record.processing_time && (
            <Text type="secondary" style={{ fontSize: '12px' }}>
              Time: {record.processing_time}s
            </Text>
          )}
        </Space>
      )
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: {
        showTitle: false
      },
      render: (description: string) => (
        <Tooltip title={description}>
          <Text type="secondary">{description || 'No description'}</Text>
        </Tooltip>
      )
    },
    {
      title: 'Uploaded',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 120,
      render: (date: string) => new Date(date).toLocaleDateString()
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (_, record: DocumentParsingLog) => (
        <Space size="small">
          <Tooltip title="View Details">
            <Button
              type="text"
              icon={<EyeOutlined />}
              size="small"
              onClick={() => navigate(`/documents/${record.id}`)}
            />
          </Tooltip>
          {record.status === 'uploaded' && (
            <Tooltip title="Start Parsing">
              <Button
                type="text"
                icon={<PlayCircleOutlined />}
                size="small"
                onClick={() => handleParse(record.id)}
                loading={parseDocumentMutation.isPending}
                style={{ color: '#1890ff' }}
              />
            </Tooltip>
          )}
          {hasReviewableSession(record) && (
            <>
              <Tooltip title="Review Parsing Results (Standard)">
                <Button
                  type="text"
                  icon={<AuditOutlined />}
                  size="small"
                  onClick={() => handleReview(record.id, false)}
                  style={{ color: '#52c41a' }}
                />
              </Tooltip>
              <Tooltip title="Review Parsing Results (Enhanced)">
                <Button
                  type="text"
                  icon={<AuditOutlined />}
                  size="small"
                  onClick={() => handleReview(record.id, true)}
                  style={{ color: '#722ed1', marginLeft: '4px' }}
                />
              </Tooltip>
            </>
          )}
          {record.file_path && (
            <Tooltip title="Download">
              <Button
                type="text"
                icon={<DownloadOutlined />}
                size="small"
                onClick={() => message.info('Download functionality coming soon')}
              />
            </Tooltip>
          )}
          <Popconfirm
            title="Delete Document"
            description="Are you sure you want to delete this document?"
            onConfirm={() => handleDelete(record.id.toString())}
            okText="Yes"
            cancelText="No"
          >
            <Tooltip title="Delete">
              <Button
                type="text"
                icon={<DeleteOutlined />}
                size="small"
                danger
                loading={deleteDocumentMutation.isPending}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      )
    }
  ];
  
  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: 24 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space align="center">
              <FileAddOutlined style={{ fontSize: '24px', color: '#fa8c16' }} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  Documents Management
                </Title>
                <Text type="secondary">
                  Upload and manage PDF documents for processing
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button
                icon={<ExportOutlined />}
                onClick={() => message.info('Export functionality coming soon')}
              >
                Export
              </Button>
              <Button
                type="primary"
                icon={<UploadOutlined />}
                onClick={() => setUploadModalVisible(true)}
              >
                Upload Document
              </Button>
            </Space>
          </Col>
        </Row>
      </div>
      
      {/* Filters */}
      <DocumentsFilter onFilter={handleFilter} loading={isLoading} />
      
      {/* Documents Table */}
      <Card>
        <Table<DocumentParsingLog>
          columns={columns}
          dataSource={documentsData?.data || []}
          loading={isLoading}
          rowKey="id"
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} documents`,
            pageSizeOptions: ['10', '20', '50', '100']
          }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
          size="small"
        />
      </Card>
      
      {/* Upload Modal */}
      <UploadModal
        visible={uploadModalVisible}
        onCancel={() => setUploadModalVisible(false)}
        onSuccess={() => refetch()}
      />
    </div>
  );
};

export default Documents;