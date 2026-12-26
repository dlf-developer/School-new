import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import {
  Video,
  Play,
  Upload,
  ExternalLink,
  X,
  Clock,
  User,
  Quote,
  Tag,
  CheckCircle2,
  FileVideo
} from 'lucide-react'

function YoutubeIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  )
}
import {
  parseYouTubeId,
  getYouTubeThumbnail,
  parseInstagramCode,
  getInstagramEmbedUrl,
  detectVideoType,
  resolveAutoThumbnail,
  extractVideoFrame
} from '../../utils/videoHelper'
import { useFeedback } from '../context/FeedbackContext'

export default function VideoTestimonialsEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [data, setData] = useState(global.videoTestimonials || {
    sectionLabel: "Community Voices",
    sectionTitle: "Video Testimonials",
    sectionSubtitle: "Hear directly from our parents, alumni, and students about their educational journeys at DLF Schools.",
    satisfactionBadge: "Parent Satisfaction",
    videos: []
  })
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:videoTestimonials'] || null)
  const [previewVideo, setPreviewVideo] = useState(null)
  const [isHeaderModalOpen, setIsHeaderModalOpen] = useState(false)
  const [headerDraft, setHeaderDraft] = useState(null)

  useEffect(() => {
    if (!isDirty && global.videoTestimonials) {
      setData(global.videoTestimonials)
    }
  }, [global.videoTestimonials, isDirty])

  useEffect(() => {
    setSectionDirty('videoTestimonials', isDirty)
    return () => setSectionDirty('videoTestimonials', false)
  }, [isDirty, setSectionDirty])

  const handleFieldChange = (field, value) => {
    setData(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdateVideos = (updatedVideos) => {
    setData(prev => ({ ...prev, videos: updatedVideos }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('videoTestimonials', data)
      if (res?.data !== undefined) setData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Video Testimonials saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Video Testimonials.')
      toast.error(err.message || 'Failed to save Video Testimonials.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Video Testimonials?',
      message: 'Restore default Video Testimonials and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('videoTestimonials')
      if (res?.data !== undefined) setData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Video Testimonials reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Video Testimonials.')
      toast.error(err.message || 'Failed to reset Video Testimonials.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleFileUpload = async (e, updateField, item) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 50 * 1024 * 1024) {
      toast.error('Video file exceeds 50MB. Consider uploading to YouTube or a CDN and pasting the link.')
      return
    }

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('scope', 'all')
      formData.append('slotKey', 'videos')
      formData.append('altText', item?.title || file.name)

      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Video upload failed')

      updateField('videoUrl', json.url)
      updateField('videoType', 'upload')
      toast.success('Video uploaded to Media Library.')

      // Auto-extract thumbnail frame if empty
      if (!item?.thumbnail) {
        const frame = await extractVideoFrame(file)
        if (frame) updateField('thumbnail', frame)
      }
    } catch (err) {
      toast.error(err.message || 'Failed to upload video to Media Library.')
    } finally {
      e.target.value = ''
    }
  }

  const videoTypeOptions = [
    { label: 'YouTube (Video / Shorts)', value: 'youtube' },
    { label: 'Instagram (Reel / Post)', value: 'instagram' },
    { label: 'Uploaded Video / MP4 Link', value: 'upload' }
  ]

  return (
    <div className="space-y-6 pb-28">
      {/* Header Info */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Video className="h-5 w-5 text-brand-greenDeep" />
            Video Testimonials Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage the "Community Voices" video cards, thumbnail images, YouTube/Instagram/MP4 links, and quotes.
          </p>
        </div>
      </div>

      {/* Section Header Summary Card */}
      <SectionSummaryCard
        title="Section Header & Badges"
        subtitle="Displayed above the video testimonials carousel on the homepage."
        icon={Video}
        actionLabel="Edit Header"
        onEdit={() => {
          setHeaderDraft({
            sectionLabel: data.sectionLabel || '',
            sectionTitle: data.sectionTitle || '',
            sectionSubtitle: data.sectionSubtitle || '',
            satisfactionBadge: data.satisfactionBadge || '',
          })
          setIsHeaderModalOpen(true)
        }}
        fields={[
          { label: 'Badge Label', value: data.sectionLabel },
          { label: 'Heading', value: data.sectionTitle },
          { label: 'Satisfaction Badge', value: data.satisfactionBadge },
          { label: 'Subtitle', value: data.sectionSubtitle, full: true },
        ]}
      />

      {/* Video Cards Repeater */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={data.videos || []}
          onUpdate={handleUpdateVideos}
          itemName="Video Testimonial"
          newItemTemplate={{
            id: `vtest-${Date.now()}`,
            title: "New Video Testimonial",
            speaker: "Parent / Student Name",
            quote: "A transformative school experience that nurtured my child's curious mind.",
            thumbnail: "/media/images/home-hero.webp",
            duration: "02:00",
            videoType: "youtube",
            videoUrl: "https://www.youtube.com/watch?v=L_LUpnjgPso",
            tag: "Parent Perspective"
          }}
          renderItemForm={(item, index, updateField) => {
            const currentType = item.videoType || detectVideoType(item.videoUrl)
            const ytId = parseYouTubeId(item.videoUrl)
            const igCode = parseInstagramCode(item.videoUrl)

            return (
              <div className="space-y-6">
                {/* Top Row: Title and Speaker */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldEditor
                    label="Video Headline / Title"
                    value={item.title}
                    onChange={(val) => updateField('title', val)}
                    placeholder="e.g. Parent Reflection — Nurturing Holistic Excellence"
                    description="Main title shown on card & modal"
                  />
                  <FieldEditor
                    label="Speaker Name & Designation"
                    value={item.speaker}
                    onChange={(val) => updateField('speaker', val)}
                    placeholder="e.g. Dr. Ananya Mukherjee (Parent of Class IX)"
                    description="Identifies who is speaking"
                  />
                </div>

                {/* Highlight Quote */}
                <FieldEditor
                  label="Highlight Quote"
                  type="textarea"
                  rows={2}
                  value={item.quote}
                  onChange={(val) => updateField('quote', val)}
                  placeholder="e.g. DLF Public School doesn't just focus on marks—it shapes character, values, and leadership."
                  description="Displayed in quotes on the testimonial card"
                />

                {/* Video Source Configuration */}
                <div className="p-4 rounded-xl bg-brand-bg/70 border border-gray-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-brand-charcoal uppercase tracking-wider flex items-center gap-2">
                      <Video className="h-4 w-4 text-brand-greenDeep" />
                      Video Source & Platform
                    </label>
                    <button
                      type="button"
                      onClick={() => setPreviewVideo(item)}
                      disabled={!item.videoUrl}
                      className="px-3 py-1 bg-brand-greenDeep/8 text-brand-greenDeep hover:bg-brand-greenDeep/15 border border-brand-greenDeep/25 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Play className="h-3 w-3 fill-brand-greenDeep" />
                      Test Play Video
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FieldEditor
                      label="Platform Type"
                      type="select"
                      options={videoTypeOptions}
                      value={currentType}
                      onChange={(val) => updateField('videoType', val)}
                      description="Choose platform format"
                    />

                    <div className="md:col-span-2">
                      <FieldEditor
                        label={
                          currentType === 'youtube'
                            ? 'YouTube URL / Video ID'
                            : currentType === 'instagram'
                            ? 'Instagram Reel / Post URL'
                            : 'Video Direct URL (.mp4 / webm)'
                        }
                        value={item.videoUrl}
                        onChange={(val) => {
                          updateField('videoUrl', val)
                          const detected = detectVideoType(val)
                          if (detected !== currentType) {
                            updateField('videoType', detected)
                          }
                        }}
                        placeholder={
                          currentType === 'youtube'
                            ? 'https://www.youtube.com/watch?v=... or ID'
                            : currentType === 'instagram'
                            ? 'https://www.instagram.com/reel/.../'
                            : 'https://cdn.example.com/video.mp4'
                        }
                        description={
                          currentType === 'youtube' && ytId
                            ? `Detected YouTube ID: ${ytId}`
                            : currentType === 'instagram' && igCode
                            ? `Detected Instagram Code: ${igCode}`
                            : 'Paste link or upload video below'
                        }
                      />
                    </div>
                  </div>

                  {/* File Upload Option for Direct Videos */}
                  {currentType === 'upload' && (
                    <div className="p-3 bg-white rounded-lg border border-dashed border-gray-300 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-brand-charcoal">
                        <FileVideo className="h-4 w-4 text-brand-greenDeep shrink-0" />
                        <div>
                          <p className="font-semibold">Upload Local Video File</p>
                          <p className="text-[10px] text-brand-muted">Supports .mp4, .webm (Max 50MB)</p>
                        </div>
                      </div>
                      <label className="px-3 py-1.5 bg-brand-greenDeep text-white hover:bg-[#22421e] rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer flex items-center gap-1.5 transition-colors shadow-sm">
                        <Upload className="h-3.5 w-3.5" />
                        Choose Video
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/ogg,video/quicktime"
                          onChange={(e) => handleFileUpload(e, updateField, item)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {/* Quick YouTube Thumbnail fetcher helper */}
                  {currentType === 'youtube' && ytId && (
                    <div className="flex items-center justify-between text-xs bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      <span className="text-amber-800 text-[11px] flex items-center gap-1.5">
                        <YoutubeIcon className="h-3.5 w-3.5 text-red-600" />
                        YouTube video detected. Auto-set high-res thumbnail?
                      </span>
                      <button
                        type="button"
                        onClick={() => updateField('thumbnail', getYouTubeThumbnail(ytId))}
                        className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Apply YouTube Thumbnail
                      </button>
                    </div>
                  )}
                </div>

                {/* Thumbnail Image Picker & Additional Meta */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <ImageUrlPicker
                      label="Card Thumbnail Image (Optional)"
                      value={item.thumbnail}
                      onChange={(val) => updateField('thumbnail', val)}
                      description={item.thumbnail ? "Custom thumbnail image" : "Auto-detected from video if left empty"}
                    />
                  </div>

                  <div className="space-y-4">
                    <FieldEditor
                      label="Duration"
                      value={item.duration}
                      onChange={(val) => updateField('duration', val)}
                      placeholder="e.g. 02:15"
                      description="Time badge on card"
                    />
                    <FieldEditor
                      label="Category Tag"
                      value={item.tag}
                      onChange={(val) => updateField('tag', val)}
                      placeholder="e.g. Parent Story"
                      description="Upper badge tag"
                    />
                  </div>
                </div>
              </div>
            )
          }}
        />
      </div>

      {/* Save Bar */}
      <SaveBar
        onSave={handleSave}
        onReset={handleReset}
        isDirty={isDirty}
        isSaving={isSaving}
        error={saveError}
        lastSavedAt={lastSavedAt}
      />

      {/* Edit Header Modal */}
      <AdminModal
        isOpen={isHeaderModalOpen && headerDraft !== null}
        onClose={() => setIsHeaderModalOpen(false)}
        isDirty={
          Boolean(headerDraft) &&
          JSON.stringify(headerDraft) !==
            JSON.stringify({
              sectionLabel: data.sectionLabel || '',
              sectionTitle: data.sectionTitle || '',
              sectionSubtitle: data.sectionSubtitle || '',
              satisfactionBadge: data.satisfactionBadge || '',
            })
        }
        title="Edit Video Testimonials Header"
        subtitle="Update the heading, eyebrow badge, and subtitle."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsHeaderModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setData((prev) => ({ ...prev, ...headerDraft }))
                setIsDirty(true)
                setSaveError('')
                setIsHeaderModalOpen(false)
              }}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        {headerDraft && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldEditor
                label="Section Badge Label"
                value={headerDraft.sectionLabel}
                onChange={(val) => setHeaderDraft((p) => ({ ...p, sectionLabel: val }))}
                placeholder="e.g. Community Voices"
              />
              <FieldEditor
                label="Section Heading"
                value={headerDraft.sectionTitle}
                onChange={(val) => setHeaderDraft((p) => ({ ...p, sectionTitle: val }))}
                placeholder="e.g. Video Testimonials"
              />
            </div>
            <FieldEditor
              label="Side Satisfaction Badge"
              value={headerDraft.satisfactionBadge}
              onChange={(val) => setHeaderDraft((p) => ({ ...p, satisfactionBadge: val }))}
              placeholder="e.g. Parent Satisfaction"
            />
            <FieldEditor
              label="Section Subtitle"
              type="textarea"
              rows={3}
              value={headerDraft.sectionSubtitle}
              onChange={(val) => setHeaderDraft((p) => ({ ...p, sectionSubtitle: val }))}
            />
          </div>
        )}
      </AdminModal>

      {/* In-Editor Video Test Modal — Unified on AdminModal */}
      <AdminModal
        isOpen={Boolean(previewVideo)}
        onClose={() => setPreviewVideo(null)}
        title={previewVideo?.title || 'Video Preview'}
        hideHeader
        backdropClassName="bg-black/90 backdrop-blur-md"
        panelClassName="relative bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/15 w-full max-w-sm sm:max-w-md h-[85dvh] max-h-[720px] flex items-center justify-center"
        bodyClassName="w-full h-full bg-black flex items-center justify-center overflow-hidden relative"
      >
        <button
          type="button"
          onClick={() => setPreviewVideo(null)}
          aria-label="Close Preview"
          className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-black/80 hover:bg-black text-white/90 hover:text-white flex items-center justify-center border border-white/20 shadow-lg cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {previewVideo &&
          (() => {
            const type = previewVideo.videoType || detectVideoType(previewVideo.videoUrl)
            const ytId = parseYouTubeId(previewVideo.videoUrl)
            const igUrl = getInstagramEmbedUrl(previewVideo.videoUrl)

            if (type === 'youtube' && ytId) {
              return (
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
                  title={previewVideo.title || 'Video Preview'}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )
            }

            if (type === 'instagram' && igUrl) {
              return (
                <iframe
                  className="w-full h-full border-0"
                  src={igUrl}
                  title={previewVideo.title || 'Instagram Reel Preview'}
                  allowTransparency="true"
                  allow="encrypted-media"
                />
              )
            }

            if (previewVideo.videoUrl) {
              return (
                <video
                  controls
                  autoPlay
                  className="w-full h-full object-cover sm:object-contain"
                  src={previewVideo.videoUrl}
                >
                  Your browser does not support the video tag.
                </video>
              )
            }

            return <p className="text-xs text-gray-400">No valid video URL found</p>
          })()}
      </AdminModal>
    </div>
  )
}
