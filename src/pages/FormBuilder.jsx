import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import {
  Plus,
  Trash2,
  Copy,
  Eye,
  Download,
  Settings,
  X,
  Check,
  ChevronUp,
  ChevronDown,
  PanelLeftClose,
  PanelLeft,
  Type,
  AtSign,
  Phone,
  Hash,
  Calendar,
  Lock,
  Link,
  AlignLeft,
  ListFilter,
  CheckSquare,
  Circle,
  ArrowLeft,
  Edit3,
  FolderOpen,
  FileText,
  Loader2,
} from 'lucide-react';

const FIELD_TYPES = [
  { id: 'text', label: 'Text Input', icon: Type },
  { id: 'email', label: 'Email', icon: AtSign },
  { id: 'phone', label: 'Phone', icon: Phone },
  { id: 'number', label: 'Number', icon: Hash },
  { id: 'date', label: 'Date', icon: Calendar },
  { id: 'password', label: 'Password', icon: Lock },
  { id: 'url', label: 'URL', icon: Link },
  { id: 'textarea', label: 'Textarea', icon: AlignLeft },
  { id: 'select', label: 'Select', icon: ListFilter },
  { id: 'checkbox', label: 'Checkbox', icon: CheckSquare },
  { id: 'radio', label: 'Radio', icon: Circle },
];

function slugify(str) {
  return (str || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    || 'field';
}

function mapToApiType(type) {
  const map = {
    text: 'text',
    email: 'text',
    phone: 'text',
    number: 'number',
    date: 'date',
    password: 'text',
    url: 'text',
    textarea: 'textarea',
    select: 'dropdown',
    checkbox: 'dropdown',
    radio: 'dropdown',
  };
  return map[type] || 'text';
}

function mapFromApiType(apiType) {
  const map = {
    text: 'text',
    number: 'number',
    date: 'date',
    textarea: 'textarea',
    dropdown: 'select',
  };
  return map[apiType] || 'text';
}

export function buildFieldsForApi(fields) {
  const seen = new Set();
  return fields.map((f, index) => {
    let key = slugify(f.label);
    if (seen.has(key)) key = `${key}_${index}`;
    seen.add(key);
    return {
      key,
      label: f.label || key,
      type: mapToApiType(f.type),
      required: !!f.required,
      regex: f.validation?.pattern || null,
      dropdownOptions: (f.options || []).map((o) => o?.label || o?.value || String(o)),
      sensitive: false,
      editableBy: 'admin',
      active: true,
    };
  });
}

function convertApiFieldsToLocal(apiFields) {
  return (apiFields || []).map((f, idx) => ({
    id: `field-${Date.now()}-${idx}`,
    key: f.key,
    type: mapFromApiType(f.type),
    label: f.label || f.key,
    placeholder: '',
    required: !!f.required,
    validation: f.regex ? { pattern: f.regex } : {},
    options: f.dropdownOptions?.length
      ? f.dropdownOptions.map((opt, i) => ({ id: `opt-${i}`, value: opt, label: opt }))
      : undefined,
    helpText: '',
  }));
}

export default function FormBuilder() {
  const { isTenant } = useAuth();
  // Tenant can only view form structure and add dropdown options; platform admin edits in admin portal
  const viewOnlyStructure = !!isTenant;

  const [mode, setMode] = useState('list'); // 'list' | 'create' | 'edit'
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await tenantApi.getFormCategories({ status: 'active' });
      setCategories(res?.data?.categories ?? res?.categories ?? []);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    if (viewOnlyStructure) return;
    setSelectedCategory(null);
    setMode('create');
  };

  const handleEdit = (category) => {
    setSelectedCategory(category);
    setMode('edit');
  };

  const handleBack = () => {
    setMode('list');
    setSelectedCategory(null);
    loadCategories();
  };

  if (mode === 'list') {
    return (
      <CategoryList
        categories={categories}
        loading={loading}
        viewOnlyStructure={viewOnlyStructure}
        onCreateNew={handleCreateNew}
        onEdit={handleEdit}
      />
    );
  }

  return (
    <FormBuilderEditor
      initialCategory={selectedCategory}
      isEditing={mode === 'edit'}
      viewOnlyStructure={viewOnlyStructure}
      onBack={handleBack}
    />
  );
}

function CategoryList({ categories, loading, viewOnlyStructure, onCreateNew, onEdit }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Form Builder</h1>
          <p className="text-muted-foreground mt-1">
            {viewOnlyStructure
              ? 'View form categories and manage dropdown options'
              : 'Create and manage form categories for employee profiles'}
          </p>
        </div>
        {!viewOnlyStructure && (
          <Button onClick={onCreateNew} className="gap-2 shadow-sm">
            <Plus size={18} />
            Create New Category
          </Button>
        )}
      </div>

      {loading ? (
        <Card className="p-8 shadow-sm border-border/50">
          <div className="flex items-center justify-center gap-3 text-muted-foreground">
            <Loader2 size={20} className="animate-spin" />
            Loading categories...
          </div>
        </Card>
      ) : categories.length === 0 ? (
        <Card className="p-12 text-center shadow-sm border-border/50">
          <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center mx-auto mb-4">
            <FolderOpen size={32} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No form categories yet</h3>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
            {viewOnlyStructure
              ? 'Form categories are configured by your platform administrator.'
              : 'Create your first form category to start collecting employee profile information.'}
          </p>
          {!viewOnlyStructure && (
            <Button onClick={onCreateNew} className="gap-2">
              <Plus size={18} />
              Create Your First Category
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Card
              key={cat._id}
              className="p-5 hover:border-primary/50 transition-colors cursor-pointer group shadow-sm border-border/50"
              onClick={() => onEdit(cat)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText size={20} className="text-primary" />
                </div>
                <Badge variant="secondary" className="text-xs">
                  {cat.fields?.length || 0} fields
                </Badge>
              </div>
              <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                {cat.categoryName}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {cat.status === 'active' ? 'Active' : 'Inactive'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 gap-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(cat);
                  }}
                >
                  <Edit3 size={14} />
                  {viewOnlyStructure ? 'View / Manage dropdowns' : 'Edit'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function FormBuilderEditor({ initialCategory, isEditing, viewOnlyStructure, onBack }) {
  const [fields, setFields] = useState(() =>
    isEditing && initialCategory?.fields?.length
      ? convertApiFieldsToLocal(initialCategory.fields)
      : []
  );
  const [preview, setPreview] = useState(false);
  const [selectedFieldId, setSelectedFieldId] = useState(null);
  const [showFieldPanel, setShowFieldPanel] = useState(!viewOnlyStructure);
  const [formName, setFormName] = useState(initialCategory?.categoryName || '');
  const [saving, setSaving] = useState(false);
  const [loadingCategory, setLoadingCategory] = useState(isEditing && initialCategory?._id);
  const [error, setError] = useState('');

  // When editing, fetch full category by ID so we have latest fields
  useEffect(() => {
    if (!isEditing || !initialCategory?._id) return;
    setLoadingCategory(true);
    tenantApi
      .getFormCategory(initialCategory._id)
      .then((res) => {
        const cat = res?.category;
        if (cat?.fields?.length) {
          setFields(convertApiFieldsToLocal(cat.fields));
        }
        if (cat?.categoryName) setFormName(cat.categoryName);
      })
      .catch((err) => setError(err?.message || 'Failed to load category.'))
      .finally(() => setLoadingCategory(false));
  }, [isEditing, initialCategory?._id]);

  const addField = (type) => {
    const newField = {
      id: `field-${Date.now()}`,
      type,
      label: `${type.charAt(0).toUpperCase() + type.slice(1)} Field`,
      placeholder: '',
      required: false,
      validation: {},
      options: ['select', 'radio', 'checkbox'].includes(type)
        ? [{ id: 'opt-1', value: 'option1', label: 'Option 1' }]
        : undefined,
      helpText: '',
    };
    setFields([...fields, newField]);
    setSelectedFieldId(newField.id);
  };

  const updateField = (id, updates) => {
    setFields(fields.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const deleteField = (id) => {
    setFields(fields.filter((f) => f.id !== id));
    if (selectedFieldId === id) setSelectedFieldId(null);
  };

  const duplicateField = (id) => {
    const field = fields.find((f) => f.id === id);
    if (field) {
      const newField = { ...field, id: `field-${Date.now()}` };
      const index = fields.findIndex((f) => f.id === id);
      const newFields = [...fields];
      newFields.splice(index + 1, 0, newField);
      setFields(newFields);
    }
  };

  const moveField = (index, dir) => {
    if (dir === -1 && index <= 0) return;
    if (dir === 1 && index >= fields.length - 1) return;
    const newFields = [...fields];
    const [removed] = newFields.splice(index, 1);
    newFields.splice(index + dir, 0, removed);
    setFields(newFields);
  };

  const handleSave = async () => {
    setError('');
    if (!formName.trim()) {
      setError('Category name is required.');
      return;
    }
    if (fields.length === 0) {
      setError('Add at least one field.');
      return;
    }
    setSaving(true);
    try {
      const apiFields = buildFieldsForApi(fields);
      const payload = { categoryName: formName.trim(), fields: apiFields };
      if (isEditing && initialCategory?._id) {
        await tenantApi.updateFormCategory(initialCategory._id, payload);
      } else {
        await tenantApi.createFormCategory(payload);
      }
      onBack();
    } catch (err) {
      setError(err?.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDropdownOptions = async () => {
    setError('');
    if (!initialCategory?._id) return;
    const dropdownFields = fields.filter((f) => f.type === 'select' && f.key);
    if (dropdownFields.length === 0) {
      setError('No dropdown fields to save.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        fields: dropdownFields.map((f) => ({
          key: f.key,
          dropdownOptions: (f.options || []).map((o) => (o.value != null && o.value !== '' ? o.value : o.label)).filter(Boolean),
        })),
      };
      await tenantApi.updateFormCategory(initialCategory._id, payload);
      onBack();
    } catch (err) {
      setError(err?.message || 'Failed to save dropdown options.');
    } finally {
      setSaving(false);
    }
  };

  const exportForm = () => {
    const formData = {
      name: formName || 'Untitled Form',
      categoryName: formName,
      fields: fields.map((f) => ({
        ...f,
        validation: { ...f.validation, required: f.required },
      })),
      createdAt: new Date().toISOString(),
    };
    const dataStr = JSON.stringify(formData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'form-config.json';
    link.click();
  };

  const selectedField = fields.find((f) => f.id === selectedFieldId);
  const hasDropdownFields = fields.some((f) => f.type === 'select');

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-background -m-6">
      {/* Header */}
      <div className="border-b border-border bg-card px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft size={20} />
          </Button>
          <Separator orientation="vertical" className="h-8" />
          <div>
            <h1 className="text-lg font-bold text-foreground">
              {viewOnlyStructure ? 'View Category' : isEditing ? 'Edit Category' : 'Create Category'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {viewOnlyStructure
                ? 'You can only add or edit dropdown options'
                : preview
                  ? 'Preview Mode'
                  : 'Edit Mode'} — {fields.length} field{fields.length !== 1 ? 's' : ''}
            </p>
          </div>
          {!viewOnlyStructure && (
            <>
              <Separator orientation="vertical" className="h-8" />
              <div className="flex items-center gap-2">
                <Label className="text-sm text-muted-foreground">Name:</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Personal Info, Banking..."
                  className="w-48 h-9"
                />
              </div>
            </>
          )}
        </div>
        <div className="flex gap-2">
          {!viewOnlyStructure && (
            <>
              <Button
                variant={preview ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPreview(!preview)}
                className="gap-2"
              >
                <Eye size={16} />
                {preview ? 'Edit' : 'Preview'}
              </Button>
              <Button variant="outline" size="sm" onClick={exportForm} className="gap-2">
                <Download size={16} />
                Export
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving} className="gap-2">
                <Check size={16} />
                {saving ? 'Saving...' : 'Save Category'}
              </Button>
            </>
          )}
          {viewOnlyStructure && hasDropdownFields && (
            <Button size="sm" onClick={handleSaveDropdownOptions} disabled={saving} className="gap-2">
              <Check size={16} />
              {saving ? 'Saving...' : 'Save dropdown options'}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="px-6 py-3 bg-destructive/10 text-destructive text-sm border-b border-border">
          {error}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Field Palette - hidden for tenant (view-only structure) */}
        {!viewOnlyStructure && !preview && showFieldPanel && (
          <div className="w-60 border-r border-border bg-muted/30 flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="font-semibold text-foreground text-sm">Field Types</h3>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowFieldPanel(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <PanelLeftClose size={16} />
              </Button>
            </div>
            <ScrollArea className="flex-1 p-3">
              <div className="space-y-1.5">
                {FIELD_TYPES.map((fieldType) => {
                  const Icon = fieldType.icon;
                  return (
                    <button
                      key={fieldType.id}
                      onClick={() => addField(fieldType.id)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-card border border-border hover:border-primary hover:bg-primary/5 transition-colors text-left text-sm group"
                    >
                      <div className="w-7 h-7 rounded bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <Icon size={14} />
                      </div>
                      <span className="font-medium text-foreground">{fieldType.label}</span>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Toggle Panel Button (when hidden) */}
        {!viewOnlyStructure && !preview && !showFieldPanel && (
          <div className="border-r border-border bg-muted/30 p-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowFieldPanel(true)}
              className="text-muted-foreground hover:text-foreground"
            >
              <PanelLeft size={18} />
            </Button>
          </div>
        )}

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto p-6 bg-muted/10">
          {loadingCategory ? (
            <div className="max-w-2xl mx-auto flex items-center justify-center min-h-[400px] gap-3 text-muted-foreground">
              <Loader2 size={24} className="animate-spin" />
              Loading category fields...
            </div>
          ) : !preview ? (
            <div className="max-w-2xl mx-auto">
              {fields.length > 0 && (
                <p className="text-sm text-muted-foreground mb-3 px-1">
                  {viewOnlyStructure
                    ? 'Click a dropdown field to add or edit options in the panel on the right.'
                    : 'Click a field to edit its settings in the panel on the right.'}
                </p>
              )}
              <div
                className={`min-h-[400px] p-5 rounded-lg border-2 border-dashed transition-colors ${fields.length === 0 ? 'border-border' : 'border-border/50'
                  }`}
              >
                {fields.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center py-16">
                    <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center mb-4">
                      <Plus size={24} className="text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No fields added yet</h3>
                    <p className="text-sm text-muted-foreground mb-6 text-center max-w-sm">
                      {viewOnlyStructure
                        ? 'No fields in this category.'
                        : 'Start building your form by adding fields from the panel on the left'}
                    </p>
                    {!viewOnlyStructure && (
                      <Button onClick={() => setShowFieldPanel(true)} className="gap-2">
                        <Plus size={18} />
                        Add Your First Field
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {fields.map((field, index) => (
                      <Card
                        key={field.id}
                        className={`p-3.5 cursor-pointer transition-all hover:shadow-sm ${selectedFieldId === field.id
                            ? 'ring-2 ring-primary bg-primary/5'
                            : 'hover:border-primary/50'
                          } ${viewOnlyStructure && field.type !== 'select' ? 'opacity-90' : ''}`}
                        onClick={() => setSelectedFieldId(field.id)}
                      >
                        <div className="flex items-center gap-3">
                          {!viewOnlyStructure && (
                            <div className="flex flex-col gap-0.5">
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveField(index, -1);
                                }}
                                disabled={index === 0}
                                className="text-muted-foreground"
                              >
                                <ChevronUp size={14} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveField(index, 1);
                                }}
                                disabled={index === fields.length - 1}
                                className="text-muted-foreground"
                              >
                                <ChevronDown size={14} />
                              </Button>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-foreground text-sm truncate">{field.label}</p>
                            <p className="text-xs text-muted-foreground">
                              {field.type}
                              {field.required && (
                                <span className="text-destructive ml-1">• Required</span>
                              )}
                              {selectedFieldId === field.id && viewOnlyStructure && field.type === 'select' && (
                                <span className="ml-1 text-primary">· Edit options</span>
                              )}
                              {selectedFieldId === field.id && !viewOnlyStructure && (
                                <span className="ml-1 text-primary">· Editing</span>
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-1" title={viewOnlyStructure && field.type === 'select' ? 'Edit dropdown options' : 'Edit field settings'}>
                            <div className={`p-1.5 rounded ${selectedFieldId === field.id ? 'bg-primary/20 text-primary' : 'text-muted-foreground'}`}>
                              <Settings size={14} />
                            </div>
                            {!viewOnlyStructure && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    duplicateField(field.id);
                                  }}
                                  className="text-muted-foreground hover:text-foreground"
                                >
                                  <Copy size={14} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteField(field.id);
                                  }}
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <PreviewForm fields={fields} formName={formName} />
          )}
        </div>

        {/* Field Settings Panel - for viewOnlyStructure only show dropdown options for select fields */}
        {!preview && selectedField && (
          <div className="w-72 border-l border-border bg-card flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                <Settings size={16} />
                {viewOnlyStructure ? 'Dropdown Options' : 'Field Settings'}
              </h3>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setSelectedFieldId(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={16} />
              </Button>
            </div>

            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                {viewOnlyStructure && selectedField.type !== 'select' ? (
                  <p className="text-sm text-muted-foreground">
                    Only dropdown (select) fields can be edited. Form structure is managed by your platform administrator.
                  </p>
                ) : (
                  <>
                    {!viewOnlyStructure && (
                      <>
                        {/* Label */}
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Label</Label>
                          <Input
                            value={selectedField.label}
                            onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                            placeholder="Field label"
                            className="h-9"
                          />
                        </div>

                        {/* Placeholder */}
                        {['text', 'email', 'phone', 'number', 'url', 'password', 'textarea'].includes(
                          selectedField.type
                        ) && (
                            <div className="space-y-1.5">
                              <Label className="text-xs font-medium">Placeholder</Label>
                              <Input
                                value={selectedField.placeholder || ''}
                                onChange={(e) =>
                                  updateField(selectedField.id, { placeholder: e.target.value })
                                }
                                placeholder="Placeholder text"
                                className="h-9"
                              />
                            </div>
                          )}

                        {/* Required */}
                        <div className="flex items-center gap-2.5">
                          <Checkbox
                            id="required"
                            checked={selectedField.required}
                            onCheckedChange={(checked) =>
                              updateField(selectedField.id, { required: checked })
                            }
                          />
                          <Label htmlFor="required" className="text-sm font-medium cursor-pointer">
                            Required Field
                          </Label>
                        </div>

                        {/* Validation */}
                        {['text', 'email', 'phone', 'number', 'password', 'url'].includes(
                          selectedField.type
                        ) && (
                            <>
                              <Separator />
                              <div className="space-y-3">
                                <h4 className="text-xs font-semibold text-foreground">Validation</h4>

                                {['text', 'password'].includes(selectedField.type) && (
                                  <>
                                    <div className="space-y-1.5">
                                      <Label className="text-xs text-muted-foreground">Min Length</Label>
                                      <Input
                                        type="number"
                                        value={selectedField.validation?.minLength ?? ''}
                                        onChange={(e) =>
                                          updateField(selectedField.id, {
                                            validation: {
                                              ...selectedField.validation,
                                              minLength: e.target.value
                                                ? parseInt(e.target.value, 10)
                                                : undefined,
                                            },
                                          })
                                        }
                                        placeholder="0"
                                        className="h-8"
                                      />
                                    </div>
                                    <div className="space-y-1.5">
                                      <Label className="text-xs text-muted-foreground">Max Length</Label>
                                      <Input
                                        type="number"
                                        value={selectedField.validation?.maxLength ?? ''}
                                        onChange={(e) =>
                                          updateField(selectedField.id, {
                                            validation: {
                                              ...selectedField.validation,
                                              maxLength: e.target.value
                                                ? parseInt(e.target.value, 10)
                                                : undefined,
                                            },
                                          })
                                        }
                                        placeholder="100"
                                        className="h-8"
                                      />
                                    </div>
                                  </>
                                )}

                                {selectedField.type === 'email' && (
                                  <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-lg">
                                    Email format is automatically validated
                                  </p>
                                )}

                                {selectedField.type === 'phone' && (
                                  <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-lg">
                                    Phone format is automatically validated
                                  </p>
                                )}

                                {selectedField.type === 'url' && (
                                  <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-lg">
                                    URL format is automatically validated
                                  </p>
                                )}
                              </div>
                            </>
                          )}

                      </>
                    )}

                    {/* Options for select/radio/checkbox */}
                    {(selectedField.type === 'select' || selectedField.options) && (
                      <>
                        <Separator />
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-semibold text-foreground">Options</h4>
                          <div className="space-y-1.5 max-h-40 overflow-y-auto">
                            {(selectedField.options || []).map((option, idx) => (
                              <div key={option.id} className="flex gap-1.5">
                                <Input
                                  value={option.label}
                                  onChange={(e) => {
                                    const newOptions = [...selectedField.options];
                                    newOptions[idx] = {
                                      ...newOptions[idx],
                                      label: e.target.value,
                                      value: e.target.value,
                                    };
                                    updateField(selectedField.id, { options: newOptions });
                                  }}
                                  placeholder="Option label"
                                  className="flex-1 h-8 text-sm"
                                />
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => {
                                    const newOptions = (selectedField.options || []).filter(
                                      (_, i) => i !== idx
                                    );
                                    updateField(selectedField.id, { options: newOptions });
                                  }}
                                  className="text-destructive hover:bg-destructive/10 shrink-0"
                                >
                                  <X size={14} />
                                </Button>
                              </div>
                            ))}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full h-8 text-xs"
                            onClick={() =>
                              updateField(selectedField.id, {
                                options: [
                                  ...(selectedField.options || []),
                                  { id: `opt-${Date.now()}`, value: '', label: 'New Option' },
                                ],
                              })
                            }
                          >
                            <Plus size={14} className="mr-1" />
                            Add Option
                          </Button>
                        </div>
                      </>
                    )}

                    {/* Help Text - only when not viewOnlyStructure */}
                    {!viewOnlyStructure && (
                      <>
                        <Separator />
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Help Text</Label>
                          <Textarea
                            value={selectedField.helpText || ''}
                            onChange={(e) => updateField(selectedField.id, { helpText: e.target.value })}
                            placeholder="Additional guidance for users"
                            rows={2}
                            className="text-sm"
                          />
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewForm({ fields, formName }) {
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});

  const validateField = (field, value) => {
    if (field.required && !value) {
      return `${field.label} is required`;
    }

    if (!value) return null;

    switch (field.type) {
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return 'Invalid email address';
        }
        break;
      case 'phone':
        if (!/^\d{10,}$/.test(value.replace(/\D/g, ''))) {
          return 'Invalid phone number';
        }
        break;
      case 'url':
        try {
          new URL(value);
        } catch {
          return 'Invalid URL';
        }
        break;
      case 'number':
        if (isNaN(value)) {
          return 'Must be a number';
        }
        break;
      case 'text':
      case 'password':
        if (field.validation?.minLength && value.length < field.validation.minLength) {
          return `Minimum ${field.validation.minLength} characters required`;
        }
        if (field.validation?.maxLength && value.length > field.validation.maxLength) {
          return `Maximum ${field.validation.maxLength} characters allowed`;
        }
        break;
    }

    return null;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    fields.forEach((field) => {
      const error = validateField(field, formData[field.id]);
      if (error) {
        newErrors[field.id] = error;
      }
    });

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      console.log('Form submitted successfully:', formData);
      alert('Form submitted successfully!');
    }
  };

  return (
    <Card className="max-w-2xl mx-auto p-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-foreground">
            {formName || 'Form Preview'}
          </h2>
          <p className="text-sm text-muted-foreground">
            This is how your form will appear to users
          </p>
        </div>

        <Separator />

        {fields.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No fields to preview. Add some fields to see the form.
          </div>
        ) : (
          fields.map((field) => (
            <div key={field.id} className="space-y-1.5">
              <Label className="text-sm font-medium">
                {field.label}
                {field.required && <span className="text-destructive ml-1">*</span>}
              </Label>

              {field.type === 'textarea' ? (
                <Textarea
                  value={formData[field.id] || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, [field.id]: e.target.value });
                    setErrors({ ...errors, [field.id]: '' });
                  }}
                  placeholder={field.placeholder}
                  className={errors[field.id] ? 'border-destructive' : ''}
                  rows={3}
                />
              ) : field.type === 'select' ? (
                <select
                  value={formData[field.id] || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, [field.id]: e.target.value });
                    setErrors({ ...errors, [field.id]: '' });
                  }}
                  className={`w-full h-9 px-3 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring ${errors[field.id] ? 'border-destructive' : 'border-input'
                    }`}
                >
                  <option value="">Select an option</option>
                  {(field.options || []).map((opt) => (
                    <option key={opt.id} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : field.type === 'checkbox' ? (
                <div className="space-y-2">
                  {(field.options || []).map((opt) => (
                    <label key={opt.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(formData[field.id] || []).includes(opt.value)}
                        onChange={(e) => {
                          const arr = formData[field.id] || [];
                          const next = e.target.checked
                            ? [...arr, opt.value]
                            : arr.filter((v) => v !== opt.value);
                          setFormData({ ...formData, [field.id]: next });
                          setErrors({ ...errors, [field.id]: '' });
                        }}
                        className="w-4 h-4 rounded border-input"
                      />
                      <span className="text-sm text-foreground">{opt.label}</span>
                    </label>
                  ))}
                </div>
              ) : field.type === 'radio' ? (
                <div className="space-y-2">
                  {(field.options || []).map((opt) => (
                    <label key={opt.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name={field.id}
                        value={opt.value}
                        checked={formData[field.id] === opt.value}
                        onChange={(e) => {
                          setFormData({ ...formData, [field.id]: e.target.value });
                          setErrors({ ...errors, [field.id]: '' });
                        }}
                        className="w-4 h-4 rounded-full border-input"
                      />
                      <span className="text-sm text-foreground">{opt.label}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <Input
                  type={field.type}
                  value={formData[field.id] || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, [field.id]: e.target.value });
                    setErrors({ ...errors, [field.id]: '' });
                  }}
                  placeholder={field.placeholder}
                  className={errors[field.id] ? 'border-destructive' : ''}
                />
              )}

              {field.helpText && (
                <p className="text-xs text-muted-foreground">{field.helpText}</p>
              )}
              {errors[field.id] && (
                <p className="text-xs text-destructive">{errors[field.id]}</p>
              )}
            </div>
          ))
        )}

        {fields.length > 0 && (
          <Button type="submit" className="w-full gap-2">
            <Check size={18} />
            Submit Form
          </Button>
        )}
      </form>
    </Card>
  );
}
