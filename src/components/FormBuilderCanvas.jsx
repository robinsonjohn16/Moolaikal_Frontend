import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
} from 'lucide-react';

const FIELD_TYPES = [
  { id: 'text', label: 'Text Input', icon: 'T' },
  { id: 'email', label: 'Email', icon: '@' },
  { id: 'phone', label: 'Phone', icon: 'P' },
  { id: 'number', label: 'Number', icon: '#' },
  { id: 'date', label: 'Date', icon: 'D' },
  { id: 'password', label: 'Password', icon: '*' },
  { id: 'url', label: 'URL', icon: 'U' },
  { id: 'textarea', label: 'Textarea', icon: 'T' },
  { id: 'select', label: 'Select', icon: 'S' },
  { id: 'checkbox', label: 'Checkbox', icon: 'C' },
  { id: 'radio', label: 'Radio', icon: 'R' },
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

export default function FormBuilderCanvas({ categoryName, initialFields = [], onSave, onCancel }) {
  const [fields, setFields] = useState(initialFields.length ? initialFields : []);
  const [preview, setPreview] = useState(false);
  const [selectedFieldId, setSelectedFieldId] = useState(null);
  const [showFieldPanel, setShowFieldPanel] = useState(true);
  const [name, setName] = useState(categoryName || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const addField = (type) => {
    const newField = {
      id: `field-${Date.now()}`,
      type,
      label: `${(type.charAt(0).toUpperCase() + type.slice(1))} Field`,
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
    if (!name.trim()) {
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
      await onSave({ categoryName: name.trim(), fields: apiFields });
      onCancel?.();
    } catch (err) {
      setError(err?.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const exportForm = () => {
    const formData = {
      name: name || 'Form',
      categoryName: name,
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

  return (
    <div className="flex flex-col bg-background border border-border rounded overflow-hidden min-h-[520px]">
      {/* Header */}
      <div className="border-b border-border bg-card p-4 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <Label className="text-xs text-muted-foreground">Category name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Banking, Personal"
              className="mt-0.5 w-48 rounded"
            />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">Form Builder</h1>
            <p className="text-xs text-muted-foreground">
              {preview ? 'Preview Mode' : 'Edit Mode'} — {fields.length} fields
            </p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button type="button" variant="outline" size="sm" className="rounded gap-2" onClick={() => setPreview(!preview)}>
            <Eye size={18} /> {preview ? 'Edit' : 'Preview'}
          </Button>
          <Button type="button" variant="outline" size="sm" className="rounded gap-2" onClick={exportForm}>
            <Download size={18} /> Export
          </Button>
          <Button type="button" size="sm" className="rounded gap-2" onClick={handleSave} disabled={saving}>
            <Check size={18} /> {saving ? 'Saving...' : 'Save category'}
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" size="sm" className="rounded" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="px-4 py-2 bg-destructive/10 text-destructive text-sm border-b border-border">{error}</div>
      )}

      <div className="flex flex-1 overflow-hidden min-h-[400px]">
        {/* Field Palette */}
        {!preview && showFieldPanel && (
          <div className="w-56 border-r border-border bg-muted/30 overflow-y-auto p-4 shrink-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-foreground text-sm">Field types</h3>
              <button type="button" onClick={() => setShowFieldPanel(false)} className="text-muted-foreground hover:text-foreground p-1">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2">
              {FIELD_TYPES.map((fieldType) => (
                <button
                  key={fieldType.id}
                  type="button"
                  onClick={() => addField(fieldType.id)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded bg-card border border-border hover:border-primary hover:bg-primary/5 transition text-left text-sm"
                >
                  <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                    {fieldType.icon}
                  </div>
                  {fieldType.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto p-6">
          {!preview ? (
            <div className="max-w-2xl mx-auto space-y-3 p-6 rounded border-2 border-dashed border-border min-h-[200px]">
              {fields.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4 text-sm">No fields added yet</p>
                  <Button type="button" size="sm" className="rounded gap-2" onClick={() => setShowFieldPanel(true)}>
                    <Plus size={18} /> Add field
                  </Button>
                </div>
              ) : (
                fields.map((field, index) => (
                  <div
                    key={field.id}
                    className={`p-4 rounded border transition cursor-pointer ${
                      selectedFieldId === field.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/50'
                    }`}
                    onClick={() => setSelectedFieldId(field.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground text-sm">{field.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {field.type}
                          {field.required && ' • Required'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded"
                          onClick={(e) => { e.stopPropagation(); moveField(index, -1); }}
                          disabled={index === 0}
                        >
                          <ChevronUp size={14} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded"
                          onClick={(e) => { e.stopPropagation(); moveField(index, 1); }}
                          disabled={index === fields.length - 1}
                        >
                          <ChevronDown size={14} />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded" onClick={(e) => { e.stopPropagation(); duplicateField(field.id); }}>
                          <Copy size={14} />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded text-destructive hover:bg-destructive/10" onClick={(e) => { e.stopPropagation(); deleteField(field.id); }}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <PreviewForm fields={fields} />
          )}
        </div>

        {/* Field Settings Panel */}
        {!preview && selectedField && (
          <div className="w-72 border-l border-border bg-card overflow-y-auto p-4 space-y-4 shrink-0">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                <Settings size={16} /> Field settings
              </h3>
              <button type="button" onClick={() => setSelectedFieldId(null)} className="text-muted-foreground hover:text-foreground p-1">
                <X size={16} />
              </button>
            </div>

            <div>
              <Label className="text-xs font-medium text-foreground">Label</Label>
              <Input
                value={selectedField.label}
                onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                className="mt-1 rounded"
              />
            </div>

            {['text', 'email', 'phone', 'number', 'url', 'password', 'textarea'].includes(selectedField.type) && (
              <div>
                <Label className="text-xs font-medium text-foreground">Placeholder</Label>
                <Input
                  value={selectedField.placeholder || ''}
                  onChange={(e) => updateField(selectedField.id, { placeholder: e.target.value })}
                  className="mt-1 rounded"
                />
              </div>
            )}

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedField.required}
                onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                className="w-4 h-4 rounded border-border"
              />
              <span className="text-sm font-medium text-foreground">Required field</span>
            </label>

            {['text', 'password'].includes(selectedField.type) && (
              <div className="border-t border-border pt-3 space-y-2">
                <h4 className="text-xs font-semibold text-foreground">Validation</h4>
                <div>
                  <Label className="text-xs">Min length</Label>
                  <Input
                    type="number"
                    value={selectedField.validation?.minLength ?? ''}
                    onChange={(e) => updateField(selectedField.id, {
                      validation: { ...selectedField.validation, minLength: e.target.value ? parseInt(e.target.value, 10) : undefined },
                    })}
                    className="mt-0.5 rounded h-8"
                  />
                </div>
                <div>
                  <Label className="text-xs">Max length</Label>
                  <Input
                    type="number"
                    value={selectedField.validation?.maxLength ?? ''}
                    onChange={(e) => updateField(selectedField.id, {
                      validation: { ...selectedField.validation, maxLength: e.target.value ? parseInt(e.target.value, 10) : undefined },
                    })}
                    className="mt-0.5 rounded h-8"
                  />
                </div>
              </div>
            )}

            {selectedField.options && (
              <div className="border-t border-border pt-3">
                <h4 className="text-xs font-semibold text-foreground mb-2">Options</h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedField.options.map((option, idx) => (
                    <div key={option.id} className="flex gap-2">
                      <Input
                        value={option.label}
                        onChange={(e) => {
                          const newOptions = [...selectedField.options];
                          newOptions[idx] = { ...newOptions[idx], label: e.target.value, value: e.target.value };
                          updateField(selectedField.id, { options: newOptions });
                        }}
                        placeholder="Label"
                        className="flex-1 rounded h-8 text-sm"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0 rounded text-destructive"
                        onClick={() => {
                          const newOptions = selectedField.options.filter((_, i) => i !== idx);
                          updateField(selectedField.id, { options: newOptions });
                        }}
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 w-full rounded text-xs"
                  onClick={() => updateField(selectedField.id, {
                    options: [...(selectedField.options || []), { id: `opt-${Date.now()}`, value: '', label: 'New option' }],
                  })}
                >
                  + Add option
                </Button>
              </div>
            )}

            <div>
              <Label className="text-xs font-medium text-foreground">Help text</Label>
              <textarea
                value={selectedField.helpText || ''}
                onChange={(e) => updateField(selectedField.id, { helpText: e.target.value })}
                placeholder="Additional guidance for users"
                className="mt-1 w-full px-3 py-2 rounded border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                rows={2}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewForm({ fields }) {
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    fields.forEach((field) => {
      if (field.required && !formData[field.id]) {
        newErrors[field.id] = `${field.label} is required`;
      }
    });
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      console.log('Form submitted:', formData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-5 p-6 bg-card rounded border border-border">
      <h2 className="text-xl font-bold text-foreground mb-4">Form preview</h2>

      {fields.map((field) => (
        <div key={field.id}>
          <label className="block text-sm font-medium text-foreground mb-2">
            {field.label}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </label>

          {field.type === 'textarea' ? (
            <textarea
              value={formData[field.id] || ''}
              onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
              placeholder={field.placeholder}
              className={`w-full px-3 py-2 rounded border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring ${errors[field.id] ? 'border-destructive' : 'border-border'}`}
              rows={3}
            />
          ) : field.type === 'select' ? (
            <select
              value={formData[field.id] || ''}
              onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
              className={`w-full px-3 py-2 rounded border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring ${errors[field.id] ? 'border-destructive' : 'border-border'}`}
            >
              <option value="">Select an option</option>
              {(field.options || []).map((opt) => (
                <option key={opt.id} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          ) : ['checkbox', 'radio'].includes(field.type) ? (
            <div className="space-y-2">
              {(field.options || []).map((opt) => (
                <label key={opt.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type={field.type}
                    name={field.id}
                    value={opt.value}
                    checked={field.type === 'radio' ? formData[field.id] === opt.value : (formData[field.id] || []).includes(opt.value)}
                    onChange={(e) => {
                      if (field.type === 'radio') setFormData({ ...formData, [field.id]: e.target.value });
                      else {
                        const arr = formData[field.id] || [];
                        const next = e.target.checked ? [...arr, opt.value] : arr.filter((v) => v !== opt.value);
                        setFormData({ ...formData, [field.id]: next });
                      }
                    }}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">{opt.label}</span>
                </label>
              ))}
            </div>
          ) : (
            <input
              type={field.type === 'url' ? 'url' : field.type}
              value={formData[field.id] || ''}
              onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
              placeholder={field.placeholder}
              className={`w-full px-3 py-2 rounded border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring ${errors[field.id] ? 'border-destructive' : 'border-border'}`}
            />
          )}

          {field.helpText && <p className="text-xs text-muted-foreground mt-1">{field.helpText}</p>}
          {errors[field.id] && <p className="text-xs text-destructive mt-1">{errors[field.id]}</p>}
        </div>
      ))}

      <Button type="submit" className="w-full rounded gap-2">
        <Check size={18} /> Submit form
      </Button>
    </form>
  );
}
