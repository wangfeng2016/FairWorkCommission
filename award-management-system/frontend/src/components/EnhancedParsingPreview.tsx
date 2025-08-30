// Enhanced Parsing Preview Component
// 展示增强解析结果的预览组件

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  Button,
  Chip,
  LinearProgress,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  FormControlLabel,
  Switch,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tooltip,
  IconButton,
  Badge,
  Divider,
  Stack
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  FilterList as FilterListIcon,
  Search as SearchIcon,
  SelectAll as SelectAllIcon,
  Clear as ClearIcon,
  Save as SaveIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import {
  EnhancedSessionData,
  EnhancedPendingItem,
  EnhancedPendingAward,
  EnhancedPendingClassification,
  EnhancedPendingPayComponent,
  EnhancedPendingLeaveEntitlement,
  EnhancedPendingTable,
  EnhancedBatchOperation,
  EnhancedFilterOptions,
  EnhancedSearchOptions,
  ENHANCED_PAY_COMPONENT_TYPES,
  ENHANCED_LEAVE_TYPES,
  ENHANCED_TABLE_TYPES
} from '../types/enhanced';
import { useEnhancedParsing, useConfidenceAnalysis } from '../hooks/useEnhancedParsing';

// ============================================================================
// Component Props
// ============================================================================

interface EnhancedParsingPreviewProps {
  sessionToken: string;
  onConfirm?: (result: any) => void;
  onCancel?: () => void;
  showActions?: boolean;
  readOnly?: boolean;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`enhanced-tabpanel-${index}`}
      aria-labelledby={`enhanced-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

// ============================================================================
// Confidence Score Component
// ============================================================================

interface ConfidenceScoreProps {
  score: number;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
}

function ConfidenceScore({ score, size = 'medium', showLabel = true }: ConfidenceScoreProps) {
  const getColor = (score: number) => {
    if (score >= 0.8) return 'success';
    if (score >= 0.6) return 'warning';
    return 'error';
  };

  const getIcon = (score: number) => {
    if (score >= 0.8) return <CheckCircleIcon />;
    if (score >= 0.6) return <WarningIcon />;
    return <ErrorIcon />;
  };

  return (
    <Tooltip title={`Confidence: ${(score * 100).toFixed(1)}%`}>
      <Chip
        icon={getIcon(score)}
        label={showLabel ? `${(score * 100).toFixed(1)}%` : undefined}
        color={getColor(score)}
        size={size}
        variant="outlined"
      />
    </Tooltip>
  );
}

// ============================================================================
// Item Status Component
// ============================================================================

interface ItemStatusProps {
  status: 'pending' | 'confirmed' | 'rejected' | 'edited';
  userEdited: boolean;
}

function ItemStatus({ status, userEdited }: ItemStatusProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'confirmed':
        return { color: 'success' as const, label: 'Confirmed', icon: <CheckCircleIcon /> };
      case 'rejected':
        return { color: 'error' as const, label: 'Rejected', icon: <ErrorIcon /> };
      case 'edited':
        return { color: 'info' as const, label: 'Edited', icon: <EditIcon /> };
      default:
        return { color: 'default' as const, label: 'Pending', icon: <InfoIcon /> };
    }
  };

  const config = getStatusConfig();

  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Chip
        icon={config.icon}
        label={config.label}
        color={config.color}
        size="small"
        variant={status === 'pending' ? 'outlined' : 'filled'}
      />
      {userEdited && (
        <Chip
          label="User Modified"
          size="small"
          color="secondary"
          variant="outlined"
        />
      )}
    </Stack>
  );
}

// ============================================================================
// Award Preview Component
// ============================================================================

interface AwardPreviewProps {
  award: EnhancedPendingAward;
  onUpdate: (updates: any) => void;
  onStatusChange: (status: 'confirmed' | 'rejected') => void;
  readOnly?: boolean;
  isSelected?: boolean;
  onSelect?: (selected: boolean) => void;
}

function AwardPreview({ award, onUpdate, onStatusChange, readOnly, isSelected, onSelect }: AwardPreviewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    awardId: award.finalAwardId || award.extractedAwardId,
    awardName: award.finalAwardName || award.extractedAwardName,
    industry: award.finalIndustry || award.extractedIndustry,
    effectiveDate: award.finalEffectiveDate || award.extractedEffectiveDate,
    publishedDate: award.finalPublishedDate || award.extractedPublishedDate
  });

  const handleSave = () => {
    onUpdate({
      finalAwardId: editData.awardId,
      finalAwardName: editData.awardName,
      finalIndustry: editData.industry,
      finalEffectiveDate: editData.effectiveDate,
      finalPublishedDate: editData.publishedDate
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditData({
      awardId: award.finalAwardId || award.extractedAwardId,
      awardName: award.finalAwardName || award.extractedAwardName,
      industry: award.finalIndustry || award.extractedIndustry,
      effectiveDate: award.finalEffectiveDate || award.extractedEffectiveDate,
      publishedDate: award.finalPublishedDate || award.extractedPublishedDate
    });
    setIsEditing(false);
  };

  return (
    <Card variant="outlined" sx={{ mb: 2 }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box display="flex" alignItems="center" gap={2}>
            {onSelect && (
              <Checkbox
                checked={isSelected || false}
                onChange={(e) => onSelect(e.target.checked)}
                disabled={readOnly}
              />
            )}
            <Typography variant="h6" component="div">
              Award Information
            </Typography>
            <ConfidenceScore score={award.confidenceScore} />
            <ItemStatus status={award.status} userEdited={award.userEdited} />
          </Box>
          
          {!readOnly && (
            <Box display="flex" gap={1}>
              {isEditing ? (
                <>
                  <IconButton onClick={handleSave} color="primary" size="small">
                    <SaveIcon />
                  </IconButton>
                  <IconButton onClick={handleCancel} size="small">
                    <CancelIcon />
                  </IconButton>
                </>
              ) : (
                <>
                  <IconButton onClick={() => setIsEditing(true)} size="small">
                    <EditIcon />
                  </IconButton>
                  <IconButton 
                    onClick={() => onStatusChange('confirmed')} 
                    color="success" 
                    size="small"
                    disabled={award.status === 'confirmed'}
                  >
                    <CheckCircleIcon />
                  </IconButton>
                  <IconButton 
                    onClick={() => onStatusChange('rejected')} 
                    color="error" 
                    size="small"
                    disabled={award.status === 'rejected'}
                  >
                    <ErrorIcon />
                  </IconButton>
                </>
              )}
            </Box>
          )}
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            {isEditing ? (
              <TextField
                fullWidth
                label="Award ID"
                value={editData.awardId}
                onChange={(e) => setEditData(prev => ({ ...prev, awardId: e.target.value }))}
                size="small"
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                <strong>Award ID:</strong> {award.finalAwardId || award.extractedAwardId}
              </Typography>
            )}
          </Grid>
          
          <Grid item xs={12} md={6}>
            {isEditing ? (
              <TextField
                fullWidth
                label="Award Name"
                value={editData.awardName}
                onChange={(e) => setEditData(prev => ({ ...prev, awardName: e.target.value }))}
                size="small"
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                <strong>Award Name:</strong> {award.finalAwardName || award.extractedAwardName}
              </Typography>
            )}
          </Grid>
          
          <Grid item xs={12} md={4}>
            {isEditing ? (
              <TextField
                fullWidth
                label="Industry"
                value={editData.industry}
                onChange={(e) => setEditData(prev => ({ ...prev, industry: e.target.value }))}
                size="small"
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                <strong>Industry:</strong> {award.finalIndustry || award.extractedIndustry}
              </Typography>
            )}
          </Grid>
          
          <Grid item xs={12} md={4}>
            {isEditing ? (
              <TextField
                fullWidth
                label="Effective Date"
                type="date"
                value={editData.effectiveDate}
                onChange={(e) => setEditData(prev => ({ ...prev, effectiveDate: e.target.value }))}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                <strong>Effective Date:</strong> {award.finalEffectiveDate || award.extractedEffectiveDate}
              </Typography>
            )}
          </Grid>
          
          <Grid item xs={12} md={4}>
            {isEditing ? (
              <TextField
                fullWidth
                label="Published Date"
                type="date"
                value={editData.publishedDate}
                onChange={(e) => setEditData(prev => ({ ...prev, publishedDate: e.target.value }))}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                <strong>Published Date:</strong> {award.finalPublishedDate || award.extractedPublishedDate}
              </Typography>
            )}
          </Grid>
        </Grid>

        <Box mt={2}>
          <Typography variant="body2" color="text.secondary">
            <strong>Related Items:</strong> {award.classificationsCount} Classifications, {award.payComponentsCount} Pay Components, {award.leaveEntitlementsCount} Leave Entitlements
          </Typography>
          <Typography variant="body2" color="text.secondary">
            <strong>Source:</strong> Page {award.sourceLocation.pageNumber}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Classification List Component
// ============================================================================

interface ClassificationListProps {
  classifications: EnhancedPendingClassification[];
  onUpdate: (id: number, updates: any) => void;
  onStatusChange: (id: number, status: 'confirmed' | 'rejected') => void;
  readOnly?: boolean;
  selectedItems?: number[];
  onSelect?: (id: number, selected: boolean) => void;
}

function ClassificationList({ classifications, onUpdate, onStatusChange, readOnly, selectedItems, onSelect }: ClassificationListProps) {
  return (
    <Box>
      {classifications.map((classification) => (
        <Card key={classification.id} variant="outlined" sx={{ mb: 2 }}>
          <CardContent>
            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
              <Box display="flex" alignItems="center" gap={2}>
                {onSelect && (
                  <Checkbox
                    checked={selectedItems?.includes(classification.id) || false}
                    onChange={(e) => onSelect(classification.id, e.target.checked)}
                    disabled={readOnly}
                  />
                )}
                <Typography variant="h6" component="div">
                  {classification.finalTitle || classification.extractedTitle}
                </Typography>
                <ConfidenceScore score={classification.confidenceScore} size="small" />
                <ItemStatus status={classification.status} userEdited={classification.userEdited} />
              </Box>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Category:</strong> {classification.finalCategory || classification.extractedCategory}
                </Typography>
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Grade:</strong> {classification.finalGrade || classification.extractedGrade}
                </Typography>
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Level:</strong> {classification.finalLevel || classification.extractedLevel}
                </Typography>
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Weekly Rate:</strong> ${classification.finalWeeklyRate || classification.extractedWeeklyRate}
                </Typography>
              </Grid>
              <Grid item xs={12} md={3}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Hourly Rate:</strong> ${classification.finalHourlyRate || classification.extractedHourlyRate}
                </Typography>
              </Grid>
            </Grid>

            <Box mt={1}>
              <Typography variant="body2" color="text.secondary">
                <strong>Pay Components:</strong> {classification.payComponentsCount}
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}

// ============================================================================
// Main Enhanced Parsing Preview Component
// ============================================================================

export default function EnhancedParsingPreview({
  sessionToken,
  onConfirm,
  onCancel,
  showActions = true,
  readOnly = false
}: EnhancedParsingPreviewProps) {
  const {
    sessionState,
    operationState,
    selectionState,
    filters,
    searchOptions,
    loadSessionData,
    refreshSessionData,
    updatePendingItem,
    batchOperation,
    confirmParsingSession,
    cancelParsingSession,
    toggleItemSelection,
    toggleSelectAll,
    clearAllSelections,
    getSelectedItemsCount,
    updateFilters,
    updateSearchOptions,
    clearFilters,
    clearSearch
  } = useEnhancedParsing();

  const confidenceAnalysis = useConfidenceAnalysis(sessionState.data);
  
  const [currentTab, setCurrentTab] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [showLowConfidenceOnly, setShowLowConfidenceOnly] = useState(false);

  // Load session data on mount
  useEffect(() => {
    loadSessionData(sessionToken);
  }, [sessionToken, loadSessionData]);

  // Filter data based on current filters
  const filteredData = useMemo(() => {
    if (!sessionState.data) return null;

    let data = { ...sessionState.data };

    if (showLowConfidenceOnly && confidenceAnalysis) {
      const lowConfidenceIds = confidenceAnalysis.lowConfidenceItems.reduce((acc, item) => {
        if (!acc[item.type]) acc[item.type] = [];
        acc[item.type].push(item.id);
        return acc;
      }, {} as Record<string, number[]>);

      data.classifications = data.classifications.filter(item => 
        lowConfidenceIds.classification?.includes(item.id)
      );
      data.payComponents = data.payComponents.filter(item => 
        lowConfidenceIds.payComponent?.includes(item.id)
      );
      data.leaveEntitlements = data.leaveEntitlements.filter(item => 
        lowConfidenceIds.leaveEntitlement?.includes(item.id)
      );
      data.tables = data.tables.filter(item => 
        lowConfidenceIds.table?.includes(parseInt(item.id))
      );
    }

    return data;
  }, [sessionState.data, showLowConfidenceOnly, confidenceAnalysis]);

  const handleItemUpdate = async (itemType: string, itemId: number, updates: any) => {
    try {
      await updatePendingItem(itemType as any, itemId, updates);
    } catch (error) {
      console.error('Failed to update item:', error);
    }
  };

  const handleItemStatusChange = async (itemType: string, itemId: number, status: 'confirmed' | 'rejected') => {
    try {
      await updatePendingItem(itemType as any, itemId, { status });
    } catch (error) {
      console.error('Failed to update item status:', error);
    }
  };

  const handleBatchOperation = async (action: 'confirm' | 'reject' | 'delete') => {
    const operation: EnhancedBatchOperation = {
      action,
      itemType: 'award', // This will be determined by selected items
      itemIds: []
    };

    // Collect all selected items
    Object.entries(selectionState.selectedItems).forEach(([type, ids]) => {
      if (ids.length > 0) {
        batchOperation({
          ...operation,
          itemType: type as any,
          itemIds: ids
        });
      }
    });
  };

  const handleConfirm = async () => {
    try {
      const result = await confirmParsingSession({
        autoConfirmHighConfidence: true,
        confidenceThreshold: 0.8
      });
      onConfirm?.(result);
    } catch (error) {
      console.error('Failed to confirm session:', error);
    }
  };

  const handleCancel = async () => {
    try {
      await cancelParsingSession();
      onCancel?.();
    } catch (error) {
      console.error('Failed to cancel session:', error);
    }
  };

  if (sessionState.isLoading) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" p={4}>
        <LinearProgress sx={{ width: '100%', mb: 2 }} />
        <Typography>Loading parsing session...</Typography>
      </Box>
    );
  }

  if (sessionState.error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {sessionState.error}
      </Alert>
    );
  }

  if (!filteredData) {
    return (
      <Alert severity="info" sx={{ m: 2 }}>
        No session data available.
      </Alert>
    );
  }

  const selectedCount = getSelectedItemsCount();

  return (
    <Box>
      {/* Header with Statistics */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={8}>
            <Typography variant="h5" gutterBottom>
              Parsing Preview
            </Typography>
            {confidenceAnalysis && (
              <Box display="flex" gap={2} alignItems="center">
                <Typography variant="body2">
                  Overall Confidence: 
                </Typography>
                <ConfidenceScore score={confidenceAnalysis.overall} showLabel />
                {confidenceAnalysis.lowConfidenceItems.length > 0 && (
                  <Chip
                    label={`${confidenceAnalysis.lowConfidenceItems.length} Low Confidence Items`}
                    color="warning"
                    size="small"
                    onClick={() => setShowLowConfidenceOnly(!showLowConfidenceOnly)}
                  />
                )}
              </Box>
            )}
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Box display="flex" gap={1} justifyContent="flex-end">
              <IconButton onClick={() => setShowFilters(!showFilters)}>
                <FilterListIcon />
              </IconButton>
              <IconButton onClick={refreshSessionData}>
                <SearchIcon />
              </IconButton>
              {selectedCount > 0 && (
                <Badge badgeContent={selectedCount} color="primary">
                  <IconButton onClick={clearAllSelections}>
                    <ClearIcon />
                  </IconButton>
                </Badge>
              )}
            </Box>
          </Grid>
        </Grid>

        {/* Batch Operations */}
        {selectedCount > 0 && !readOnly && (
          <Box mt={2} p={2} bgcolor="action.hover" borderRadius={1}>
            <Typography variant="body2" gutterBottom>
              {selectedCount} items selected
            </Typography>
            <Box display="flex" gap={1}>
              <Button
                size="small"
                color="success"
                onClick={() => handleBatchOperation('confirm')}
                disabled={operationState.isLoading}
              >
                Confirm Selected
              </Button>
              <Button
                size="small"
                color="error"
                onClick={() => handleBatchOperation('reject')}
                disabled={operationState.isLoading}
              >
                Reject Selected
              </Button>
              <Button
                size="small"
                onClick={() => handleBatchOperation('delete')}
                disabled={operationState.isLoading}
              >
                Delete Selected
              </Button>
            </Box>
          </Box>
        )}
      </Paper>

      {/* Filters Panel */}
      {showFilters && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Filters
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={showLowConfidenceOnly}
                    onChange={(e) => setShowLowConfidenceOnly(e.target.checked)}
                  />
                }
                label="Show Low Confidence Only"
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <Button onClick={clearFilters} size="small">
                Clear Filters
              </Button>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Tabs */}
      <Paper sx={{ mb: 2 }}>
        <Tabs value={currentTab} onChange={(_, newValue) => setCurrentTab(newValue)}>
          <Tab label={`Award (1)`} />
          <Tab label={`Classifications (${filteredData.classifications.length})`} />
          <Tab label={`Pay Components (${filteredData.payComponents.length})`} />
          <Tab label={`Leave Entitlements (${filteredData.leaveEntitlements.length})`} />
          <Tab label={`Tables (${filteredData.tables.length})`} />
        </Tabs>
      </Paper>

      {/* Tab Panels */}
      <TabPanel value={currentTab} index={0}>
        <AwardPreview
          award={filteredData.award}
          onUpdate={(updates) => handleItemUpdate('award', filteredData.award.id, updates)}
          onStatusChange={(status) => handleItemStatusChange('award', filteredData.award.id, status)}
          readOnly={readOnly}
          isSelected={selectionState.selectedItems.award.includes(filteredData.award.id)}
          onSelect={(selected) => toggleItemSelection('award', filteredData.award.id)}
        />
      </TabPanel>

      <TabPanel value={currentTab} index={1}>
        <ClassificationList
          classifications={filteredData.classifications}
          onUpdate={(id, updates) => handleItemUpdate('classification', id, updates)}
          onStatusChange={(id, status) => handleItemStatusChange('classification', id, status)}
          readOnly={readOnly}
          selectedItems={selectionState.selectedItems.classification}
          onSelect={(id, selected) => toggleItemSelection('classification', id)}
        />
      </TabPanel>

      <TabPanel value={currentTab} index={2}>
        <Typography>Pay Components implementation...</Typography>
      </TabPanel>

      <TabPanel value={currentTab} index={3}>
        <Typography>Leave Entitlements implementation...</Typography>
      </TabPanel>

      <TabPanel value={currentTab} index={4}>
        <Typography>Tables implementation...</Typography>
      </TabPanel>

      {/* Action Buttons */}
      {showActions && !readOnly && (
        <Paper sx={{ p: 2, mt: 2 }}>
          <Box display="flex" justifyContent="flex-end" gap={2}>
            <Button
              variant="outlined"
              onClick={handleCancel}
              disabled={operationState.isLoading}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handleConfirm}
              disabled={operationState.isLoading}
            >
              Confirm & Save
            </Button>
          </Box>
        </Paper>
      )}

      {/* Loading Overlay */}
      {operationState.isLoading && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bgcolor="rgba(0,0,0,0.5)"
          display="flex"
          alignItems="center"
          justifyContent="center"
          zIndex={9999}
        >
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <LinearProgress sx={{ mb: 2 }} />
            <Typography>
              {operationState.lastOperation === 'confirm' ? 'Confirming session...' :
               operationState.lastOperation === 'batch' ? 'Processing batch operation...' :
               'Processing...'}
            </Typography>
          </Paper>
        </Box>
      )}
    </Box>
  );
}