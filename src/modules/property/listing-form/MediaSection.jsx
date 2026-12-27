import React, { useEffect, useMemo } from 'react'
import { errorMessage, getFullImageUrl } from '@/api/axios'
import * as propertyService from '@/services/propertyService'
import { notifyError, notifySuccess } from '@/shared/utils/toast'
import { useConfirm } from '@/shared/components/ConfirmProvider'
import FieldError from './FieldError'
import Thumb from './Thumb'
import { MAX_IMAGES, MAX_UPLOAD_MB } from './listingForm'

/** Object URLs for files the user picked but has not uploaded yet. */
const usePreviews = (files) => {
  const urls = useMemo(() => files.map(f => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach(u => URL.revokeObjectURL(u)), [urls])
  return urls
}

/**
 * Photos, panoramas and the video. `saved` holds what is already on the server and changes at once;
 * `images`, `tours` and `video` are picked files that are uploaded when the listing is saved.
 */
export default function MediaSection({ listingId, saved, onSavedChange, images, setImages, tours, setTours, video, setVideo, errors }) {
  const confirm = useConfirm()
  const imagePreviews = usePreviews(images)
  const tourPreviews = usePreviews(tours)
  const invalid = (name) => (errors[name] ? 'is-invalid' : '')

  const pickFiles = (kind, add) => (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = '' // so the same file can be picked again after removing it
    const usable = files.filter(f => f.type.startsWith(`${kind}/`) && f.size <= MAX_UPLOAD_MB * 1024 * 1024)
    if (usable.length < files.length) notifyError(`Choose ${kind} files of up to ${MAX_UPLOAD_MB} MB`)
    if (usable.length) add(usable)
  }

  const without = (index) => (list) => list.filter((_, i) => i !== index)

  const removeSaved = async (kind, itemId, request) => {
    if (!await confirm({ title: 'Delete this file?', message: 'It is removed from your listing at once.', confirmLabel: 'Delete', variant: 'danger' })) return
    try {
      await request(listingId, itemId)
      onSavedChange(prev => ({ ...prev, [kind]: prev[kind].filter(m => m.id !== itemId) }))
    } catch (err) {
      notifyError(errorMessage(err, 'Could not delete this file'))
    }
  }

  const makeCover = async (imageId) => {
    try {
      await propertyService.setCoverImage(listingId, imageId)
      onSavedChange(prev => ({ ...prev, images: prev.images.map(i => ({ ...i, cover: i.id === imageId })) }))
      notifySuccess('Cover photo changed')
    } catch (err) {
      notifyError(errorMessage(err, 'Could not change the cover photo'))
    }
  }

  return (
    <>
      <h2 className="form-part">Photos and tour</h2>
      <div className="row g-4 mb-5">
        <div className="col-12">
          <label className="form-label" htmlFor="listing-photos">Photos * <span className="text-muted fw-normal">(up to {MAX_IMAGES})</span></label>
          <input id="listing-photos" type="file" className={`form-control ${invalid('images')}`} accept="image/jpeg,image/png,image/webp" multiple
            onChange={pickFiles('image', files => setImages(prev => [...prev, ...files]))} />
          <FieldError message={errors.images} />
          {(saved.images.length > 0 || images.length > 0) && (
            <div className="d-flex gap-2 mt-3 flex-wrap">
              {saved.images.map((img, i) => (
                <Thumb key={img.id} src={getFullImageUrl(img.imageUrl)} label={`photo ${i + 1}`} isCover={img.cover}
                  onCover={() => makeCover(img.id)} onRemove={() => removeSaved('images', img.id, propertyService.deleteImage)} />
              ))}
              {imagePreviews.map((src, i) => (
                <Thumb key={src} src={src} label={`new photo ${i + 1}`} onRemove={() => setImages(without(i))} />
              ))}
            </div>
          )}
        </div>

        <div className="col-12">
          <label className="form-label" htmlFor="listing-tours">360° virtual tour <span className="text-muted fw-normal">(optional panorama photos, one per room)</span></label>
          <input id="listing-tours" type="file" className="form-control" accept="image/jpeg,image/png,image/webp" multiple
            onChange={pickFiles('image', files => setTours(prev => [...prev, ...files]))} />
          {(saved.tours.length > 0 || tours.length > 0) && (
            <div className="d-flex gap-2 mt-3 flex-wrap">
              {saved.tours.map((t, i) => (
                <Thumb key={t.id} src={getFullImageUrl(t.thumbnailUrl || t.tourUrl)} label={`panorama ${i + 1}`} onRemove={() => removeSaved('tours', t.id, propertyService.deleteTour)} />
              ))}
              {tourPreviews.map((src, i) => (
                <Thumb key={src} src={src} label={`new panorama ${i + 1}`} onRemove={() => setTours(without(i))} />
              ))}
            </div>
          )}
        </div>

        <div className="col-12">
          <label className="form-label" htmlFor="listing-video">Video <span className="text-muted fw-normal">(optional, up to {MAX_UPLOAD_MB} MB)</span></label>
          <input id="listing-video" type="file" className="form-control" accept="video/mp4,video/webm" onChange={pickFiles('video', files => setVideo(files[0]))} />
          {video && (
            <div className="small mt-2">{video.name} <button type="button" className="btn btn-link btn-sm text-danger" onClick={() => setVideo(null)}>Remove</button></div>
          )}
          {saved.videos.map(v => (
            <div key={v.id} className="d-flex align-items-end gap-2 mt-3">
              <video src={getFullImageUrl(v.videoUrl)} controls preload="metadata" style={{ width: 240, borderRadius: 'var(--radius-md)' }} />
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeSaved('videos', v.id, propertyService.deleteVideo)}>Delete video</button>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
