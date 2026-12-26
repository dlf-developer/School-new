import React, { useState, useEffect } from "react";
import { useSiteData } from "../../hooks/useSiteData";
import FieldEditor from "../components/FieldEditor";
import CardRepeater from "../components/CardRepeater";
import ImageUrlPicker from "../components/ImageUrlPicker";
import SaveBar from "../components/SaveBar";
import AdminModal from "../components/AdminModal";
import SectionSummaryCard from "../components/SectionSummaryCard";
import { Target, Eye, Image as ImageIcon } from "lucide-react";
import { useFeedback } from '../context/FeedbackContext'

export default function VisionMissionEditor() {
  const { toast, confirm } = useFeedback()
  const {
    global,
    saveGlobal,
    resetGlobal,
    setSectionDirty,
    lastSavedMap,
  } = useSiteData();
  const [vmData, setVmData] = useState(
    global.visionMission,
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState(
    lastSavedMap?.["global:visionMission"] || null,
  );
  const [editKey, setEditKey] = useState(null);
  const [draft, setDraft] = useState({});
  const [baseline, setBaseline] = useState("");

  const openModal = (key, data) => {
    setDraft(data);
    setBaseline(JSON.stringify(data));
    setEditKey(key);
  };
  const closeModal = () => {
    setEditKey(null);
    setDraft({});
    setBaseline("");
  };
  const applyModal = () => {
    setVmData((prev) => {
      if (editKey === "hero") {
        return { ...prev, heroLabel: draft.heroLabel, heroTitle: draft.heroTitle, heroSubtitle: draft.heroSubtitle };
      }
      if (editKey === "vision") {
        return { ...prev, vision: { ...(prev?.vision || {}), ...draft } };
      }
      if (editKey === "mission") {
        return { ...prev, mission: { ...(prev?.mission || {}), ...draft } };
      }
      if (editKey === "gallery") {
        return { ...prev, galleryImage: draft.galleryImage, galleryCaption: draft.galleryCaption };
      }
      return prev;
    });
    setIsDirty(true);
    setSaveError("");
    closeModal();
  };

  useEffect(() => {
    if (!isDirty) {
      setVmData(global.visionMission);
    }
  }, [global.visionMission, isDirty]);

  useEffect(() => {
    setSectionDirty("visionMission", isDirty);
    return () => setSectionDirty("visionMission", false);
  }, [isDirty, setSectionDirty]);

  const handleFieldChange = (field, value) => {
    setVmData((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
    setSaveError("");
  };

  const handleNestedFieldChange = (
    parent,
    field,
    value,
  ) => {
    setVmData((prev) => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value,
      },
    }));
    setIsDirty(true);
    setSaveError("");
  };

  const handleUpdatePublications = (updatedPubs) => {
    setVmData((prev) => ({
      ...prev,
      publications: updatedPubs,
    }));
    setIsDirty(true);
    setSaveError("");
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setSaveError("");
      const res = await saveGlobal("visionMission", vmData);
      if (res?.data !== undefined) setVmData(res.data);
      setLastSavedAt(res?.savedAt || new Date());
      setIsDirty(false);
      toast.success('Vision & Mission saved.')
    } catch (err) {
      setSaveError(
        err.message || "Failed to save Vision & Mission.",
      );
      toast.error(err.message || 'Failed to save Vision & Mission.')
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Vision & Mission?',
      message: 'Restore default Vision & Mission content and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true);
      setSaveError("");
      const res = await resetGlobal("visionMission");
      if (res?.data !== undefined) setVmData(res.data);
      setLastSavedAt(res?.savedAt || new Date());
      setIsDirty(false);
      toast.success('Vision & Mission reset to defaults.')
    } catch (err) {
      setSaveError(
        err.message || "Failed to reset Vision & Mission.",
      );
      toast.error(err.message || 'Failed to reset Vision & Mission.')
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Target className="h-5 w-5 text-brand-greenDeep" />
            Vision & Mission Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage the titles, vision quotes, mission text
            statements, gallery image, and publication
            documents.
          </p>
        </div>
      </div>

      {/* Hero Header Summary Card */}
      <SectionSummaryCard
        title="Page Header Content"
        icon={Target}
        actionLabel="Edit Header"
        onEdit={() =>
          openModal("hero", {
            heroLabel: vmData?.heroLabel || "",
            heroTitle: vmData?.heroTitle || "",
            heroSubtitle: vmData?.heroSubtitle || "",
          })
        }
        fields={[
          { label: "Hero Label", value: vmData?.heroLabel },
          { label: "Hero Title", value: vmData?.heroTitle },
          { label: "Subtitle", value: vmData?.heroSubtitle, full: true },
        ]}
      />

      {/* Vision & Mission Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SectionSummaryCard
          title={vmData?.vision?.title || "Our Vision"}
          icon={Eye}
          badge={vmData?.vision?.badge || ""}
          actionLabel="Edit Vision"
          onEdit={() =>
            openModal("vision", {
              title: vmData?.vision?.title || "",
              quote: vmData?.vision?.quote || "",
              badge: vmData?.vision?.badge || "",
            })
          }
          fields={[{ label: "Vision Statement", value: vmData?.vision?.quote, full: true }]}
        />

        <SectionSummaryCard
          title={vmData?.mission?.title || "Our Mission"}
          icon={Target}
          badge={vmData?.mission?.badge || ""}
          actionLabel="Edit Mission"
          onEdit={() =>
            openModal("mission", {
              title: vmData?.mission?.title || "",
              text: vmData?.mission?.text || "",
              badge: vmData?.mission?.badge || "",
            })
          }
          fields={[{ label: "Mission Statement", value: vmData?.mission?.text, full: true }]}
        />
      </div>

      {/* Gallery Image Summary Card */}
      <SectionSummaryCard
        title="Feature Media Image"
        icon={ImageIcon}
        thumbnail={vmData?.galleryImage || ""}
        actionLabel="Edit Image"
        onEdit={() =>
          openModal("gallery", {
            galleryImage: vmData?.galleryImage || "",
            galleryCaption: vmData?.galleryCaption || "",
          })
        }
        fields={[{ label: "Caption", value: vmData?.galleryCaption, full: true }]}
      />

      <AdminModal
        isOpen={Boolean(editKey)}
        onClose={closeModal}
        isDirty={Boolean(editKey) && JSON.stringify(draft) !== baseline}
        title={
          editKey === "hero"
            ? "Edit Page Header"
            : editKey === "vision"
            ? "Edit Vision Statement"
            : editKey === "mission"
            ? "Edit Mission Statement"
            : "Edit Feature Media Image"
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        {editKey === "hero" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldEditor label="Hero Label" value={draft.heroLabel || ""} onChange={(v) => setDraft((p) => ({ ...p, heroLabel: v }))} />
              <FieldEditor label="Hero Title" value={draft.heroTitle || ""} onChange={(v) => setDraft((p) => ({ ...p, heroTitle: v }))} />
            </div>
            <FieldEditor label="Hero Subtitle" type="textarea" rows={3} value={draft.heroSubtitle || ""} onChange={(v) => setDraft((p) => ({ ...p, heroSubtitle: v }))} />
          </div>
        )}
        {editKey === "vision" && (
          <div className="space-y-4">
            <FieldEditor label="Vision Card Title" value={draft.title || ""} onChange={(v) => setDraft((p) => ({ ...p, title: v }))} />
            <FieldEditor label="Vision Statement Quote" type="textarea" rows={4} value={draft.quote || ""} onChange={(v) => setDraft((p) => ({ ...p, quote: v }))} />
            <FieldEditor label="Vision Accent Badge" value={draft.badge || ""} onChange={(v) => setDraft((p) => ({ ...p, badge: v }))} />
          </div>
        )}
        {editKey === "mission" && (
          <div className="space-y-4">
            <FieldEditor label="Mission Card Title" value={draft.title || ""} onChange={(v) => setDraft((p) => ({ ...p, title: v }))} />
            <FieldEditor label="Mission Statement Text" type="textarea" rows={4} value={draft.text || ""} onChange={(v) => setDraft((p) => ({ ...p, text: v }))} />
            <FieldEditor label="Mission Accent Badge" value={draft.badge || ""} onChange={(v) => setDraft((p) => ({ ...p, badge: v }))} />
          </div>
        )}
        {editKey === "gallery" && (
          <div className="space-y-4">
            <ImageUrlPicker label="Gallery Image URL" value={draft.galleryImage || ""} onChange={(v) => setDraft((p) => ({ ...p, galleryImage: v }))} />
            <FieldEditor label="Image Caption Description" type="textarea" rows={3} value={draft.galleryCaption || ""} onChange={(v) => setDraft((p) => ({ ...p, galleryCaption: v }))} />
          </div>
        )}
      </AdminModal>

      {/* Publications / Documents */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={vmData?.publications || []}
          onUpdate={handleUpdatePublications}
          title="Publications & Documents"
          itemName="Publication"
          newItemTemplate={{
            title: "Document Title",
            subtitle: "PDF Document",
            desc: "Detailed description of the document...",
            url: "/document.pdf",
            icon: "FileText",
          }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Document Title"
                  value={item.title}
                  onChange={(val) =>
                    updateField("title", val)
                  }
                  placeholder="e.g. Alumni Connect - 2nd Edition"
                />
                <FieldEditor
                  label="Document Subtitle"
                  value={item.subtitle}
                  onChange={(val) =>
                    updateField("subtitle", val)
                  }
                  placeholder="e.g. PDF Document"
                />
                <FieldEditor
                  label="Icon Representative"
                  value={item.icon || "FileText"}
                  onChange={(val) =>
                    updateField("icon", val)
                  }
                  placeholder="e.g. FileText, Users, Award"
                  description="Lucide icon name string"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldEditor
                  label="File URL/Path"
                  value={item.url}
                  onChange={(val) =>
                    updateField("url", val)
                  }
                  placeholder="e.g. /Alumni_Connect.pdf or https://..."
                  description="Local path (starts with /) or absolute web link"
                />
                <FieldEditor
                  label="Document Description"
                  type="textarea"
                  value={item.desc}
                  onChange={(val) =>
                    updateField("desc", val)
                  }
                  placeholder="Write a brief overview of document contents..."
                  rows={3}
                />
              </div>
            </div>
          )}
        />
      </div>

      <SaveBar
        onSave={handleSave}
        onReset={handleReset}
        isDirty={isDirty}
        isSaving={isSaving}
        error={saveError}
        lastSavedAt={lastSavedAt}
      />
    </div>
  );
}
