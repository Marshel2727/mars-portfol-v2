"use client";

import AccessibleDialog from "@/components/ui/AccessibleDialog";
import { safePublicHref } from "@/lib/publicLinks";
import { getImageUrl } from "@/lib/utils";

import { useSiteContent } from "./SiteContentProvider";

interface ResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  cvUrl?: string;
  fullName?: string;
}

export default function ResumeModal({ isOpen, onClose, cvUrl, fullName }: ResumeModalProps) {
  const content = useSiteContent();

  const candidateCvUrl = cvUrl?.trim() || content.resume.fallback_cv_url.trim();
  const validCvUrl = candidateCvUrl === "/Marshel_CV_Fullstack_IoT.pdf" ? undefined : safePublicHref(candidateCvUrl);
  const targetCvUrl = validCvUrl?.startsWith("/static/uploads/") ? getImageUrl(validCvUrl) : validCvUrl;
  const modalTitle = content.resume.title_template.replace("{name}", fullName || "Marshel");

  return (
    <AccessibleDialog
      isOpen={isOpen}
      onClose={onClose}
      overlayClassName="resume-modal-overlay"
      panelClassName="resume-modal-container"
      ariaLabel="Curriculum Vitae Viewer"
    >
        <header className="resume-modal-header">
          <div>
            <p className="eyebrow eyebrow--technical" style={{ fontSize: 12 }}>{content.resume.eyebrow}</p>
            <h3 className="resume-modal-title">{modalTitle}</h3>
          </div>
          <button type="button" className="resume-modal-close" onClick={onClose} aria-label="Tutup modal CV">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <div className="resume-modal-body">
          <div className="resume-preview-card">
            <div className="resume-preview-header">
              <span className="resume-tag">{content.resume.tag}</span>
              <span className="resume-spec">{content.resume.version}</span>
            </div>
            <p className="resume-preview-desc">
              {content.resume.description}
            </p>
            <div className="resume-preview-highlights">
              {content.resume.highlights.map((highlight) => (
                <div key={`${highlight.label}-${highlight.value}`}>
                  <span>{highlight.label}</span><strong>{highlight.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        <footer className="resume-modal-footer">
          {targetCvUrl ? <a
            className="button"
            href={targetCvUrl}
            target="_blank"
            rel="noreferrer"
            download={content.resume.download_filename}
          >
            {content.resume.download_label}
          </a> : <p role="status">{content.resume.unavailable_message}</p>}
          <button type="button" className="button button--secondary" onClick={onClose}>
            {content.resume.close_label}
          </button>
        </footer>
    </AccessibleDialog>
  );
}
