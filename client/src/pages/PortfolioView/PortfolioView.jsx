import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { portfolioService } from '../../services/portfolioService';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';
import { getFileType, formatDate } from '../../utils/formatters';
import ModelViewer from '../../components/model-viewer/ModelViewer';
import Spinner from '../../components/ui/Spinner/Spinner';
import styles from './PortfolioView.module.css';
import Button from '../../components/ui/Button/Button';

const FILE_TABS = [
  { key: 'all', label: 'Все' },
  { key: 'image', label: 'Изображения' },
  { key: 'video', label: 'Видео' },
];

const gradients = {
  image: 'linear-gradient(135deg, #1e3a6e 0%, #2d5099 50%, #1a2f5e 100%)',
  video: 'linear-gradient(135deg, #1e3a6e 0%, #2d5099 50%, #1a2f5e 100%)',
  document: 'linear-gradient(135deg, #1e3a6e 0%, #2d5099 50%, #1a2f5e 100%)',
  other: 'linear-gradient(135deg, #1e3a6e 0%, #2d5099 50%, #1a2f5e 100%)',
};

const icons = {
  image: (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none"
      stroke="rgba(255,255,255,0.45)" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  ),
  video: (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none"
      stroke="rgba(255,255,255,0.45)" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
    </svg>
  ),
  document: (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none"
      stroke="rgba(255,255,255,0.45)" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  ),
  other: (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none"
      stroke="rgba(255,255,255,0.45)" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
    </svg>
  ),
};

const ArrowLeftIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const EditIcon = () => (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24"
    stroke="currentColor" strokeWidth="2">
    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const DeleteIcon = () => (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24"
    stroke="currentColor" strokeWidth="2">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
  </svg>
);

const FullscreenEnterIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
  </svg>
);

const FullscreenExitIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 9V4.5M9 9H4.5M9 9 3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5 5.25 5.25" />
  </svg>
);

const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
    <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18l6-6-6-6" />
  </svg>
);

// ── Лайтбокс ────────────────────────────────────────────────
function Lightbox({ files, initialIndex, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const current = files[index];
  const type = getFileType(current.original_name);
  const fileUrl = `/uploads/${current.file_path}`;

  const prev = useCallback(() => setIndex(i => (i - 1 + files.length) % files.length), [files.length]);
  const next = useCallback(() => setIndex(i => (i + 1) % files.length), [files.length]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, prev, next]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div className={styles.lightboxOverlay} onClick={onClose}>
      <div className={styles.lightboxTopBar} onClick={e => e.stopPropagation()}>
        <span className={styles.lightboxFileName}>{current.original_name}</span>
        <div className={styles.lightboxTopActions}>
          <a href={fileUrl} download className={styles.lightboxDownloadBtn}
            onClick={e => e.stopPropagation()}>
            <DownloadIcon /> Скачать
          </a>
          <button className={styles.lightboxCloseBtn} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
      </div>

      <div className={styles.lightboxContent} onClick={e => e.stopPropagation()}>
        {type === 'image' ? (
          <img src={fileUrl} alt={current.original_name} className={styles.lightboxImage} />
        ) : type === 'video' ? (
          <video src={fileUrl} controls autoPlay className={styles.lightboxVideo} />
        ) : null}
      </div>

      {files.length > 1 && (
        <>
          <button className={styles.lightboxPrevBtn}
            onClick={e => { e.stopPropagation(); prev(); }}>
            <ChevronLeftIcon />
          </button>
          <button className={styles.lightboxNextBtn}
            onClick={e => { e.stopPropagation(); next(); }}>
            <ChevronRightIcon />
          </button>
          <div className={styles.lightboxCounter}>{index + 1} / {files.length}</div>
        </>
      )}
    </div>
  );
}

// ── Основной компонент ───────────────────────────────────────
export default function PortfolioView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [previewSent, setPreviewSent] = useState(false);
  const [deletedFileIds, setDeletedFileIds] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const viewerRef = React.useRef(null);

  const handleFullscreen = useCallback(() => {
    const el = viewerRef.current;
    if (!el) return;

    if (
      !document.fullscreenElement &&
      !document.webkitFullscreenElement
    ) {
      if (el.requestFullscreen) {
        el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen(); // iOS Safari
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  }, []);

  useEffect(() => {
    const handler = () => {
      const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      setIsFullscreen(fs);
      if (!fs) setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
    };
    document.addEventListener('fullscreenchange', handler);
    document.addEventListener('webkitfullscreenchange', handler);
    return () => {
      document.removeEventListener('fullscreenchange', handler);
      document.removeEventListener('webkitfullscreenchange', handler);
    };
  }, []);

  const isStudent = user?.role === ROLES.STUDENT;
  const handleBack = () => navigate(-1);

  const handlePreviewReady = useCallback(async (blob) => {
    if (previewSent) return;
    setPreviewSent(true);
    try {
      const fd = new FormData();
      fd.append('preview', blob, 'preview.jpg');
      const token = localStorage.getItem('token');
      await fetch(`/api/portfolios/${id}/preview`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: fd,
      });
    } catch (err) {
      console.warn('Preview save failed:', err.message);
    }
  }, [id, previewSent]);

  const handleDeleteFile = async (fileId) => {
    if (!confirm('Удалить файл?')) return;
    try {
      await portfolioService.deleteFile(id, fileId);
      setDeletedFileIds(prev => [...prev, fileId]);
    } catch (err) {
      alert(err.message);
    }
  };

  useEffect(() => {
    portfolioService.getById(id)
      .then(setPortfolio).catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading-center"><Spinner /></div>;
  if (!portfolio) return <div className={styles.notFound}>Портфолио не найдено</div>;

  const files = portfolio.files || [];
  const filtered = (activeTab === 'all'
    ? files
    : files.filter(f => getFileType(f.original_name) === activeTab)
  ).filter(f => !deletedFileIds.includes(f.id));

  const viewableFiles = filtered.filter(f => {
    const t = getFileType(f.original_name);
    return t === 'image' || t === 'video';
  });

  const tabsWithCount = FILE_TABS.map(t => ({
    ...t,
    label: t.key === 'all'
      ? `Все (${files.length})`
      : `${t.label} (${files.filter(f => getFileType(f.original_name) === t.key).length})`,
  }));

  const openLightbox = (file) => {
    const idx = viewableFiles.findIndex(f => f.id === file.id);
    if (idx !== -1) setLightbox({ files: viewableFiles, index: idx });
  };

  return (
    <div className={styles.container}>
      {lightbox && (
        <Lightbox
          files={lightbox.files}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}

      <div className={styles.topBar}>
        <button className={styles.backBtn} onClick={handleBack}>
          <ArrowLeftIcon />
          <span>Назад в портфолио</span>
        </button>
        {isStudent && (
          <div className={styles.actionBtns}>
            <Button variant="secondary" onClick={() => navigate(ROUTES.PORTFOLIO_EDIT(id))}>
              <EditIcon />
              <span className={styles.btnLabel}>Изменить</span>
            </Button>
            <Button variant="danger" onClick={async () => {
              if (!confirm('Удалить портфолио?')) return;
              await portfolioService.delete(id);
              navigate(ROUTES.PORTFOLIO);
            }}>
              <DeleteIcon />
              <span className={styles.btnLabel}>Удалить</span>
            </Button>
          </div>
        )}
      </div>

      <div ref={viewerRef} className={styles.viewerSection}>
        <button className={styles.fullscreenBtn} onClick={handleFullscreen}
          title={isFullscreen ? 'Выйти из полного экрана' : 'Полный экран'}>
          {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
        </button>
        <div className={styles.viewerModel}>
          {portfolio.model_path ? (
            <ModelViewer
              modelUrl={`/uploads/${portfolio.model_path}`}
              onPreviewReady={handlePreviewReady}
            />
          ) : (
            <div className={styles.noModel}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1">
                <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
              </svg>
              <span>3D-модель не загружена</span>
            </div>
          )}
        </div>
      </div>

      <div className={styles.infoSection}>
        <div className={styles.infoHeader}>
          <h1 className={styles.title}>{portfolio.title}</h1>
        </div>
        {portfolio.description && (
          <p className={styles.description}>{portfolio.description}</p>
        )}
        <div className={styles.infoGrid}>
          <div className={styles.infoRow}>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Автор</span>
              <span className={styles.infoValue}>{portfolio.student_name}</span>
            </div>
            {portfolio.group_name && (
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Группа</span>
                <span className={styles.infoValue}>{portfolio.group_name}</span>
              </div>
            )}
            {portfolio.course_number && (
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Курс</span>
                <span className={styles.infoValue}>{portfolio.course_number}</span>
              </div>
            )}
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Дата</span>
              <span className={styles.infoValue}>{formatDate(portfolio.created_at)}</span>
            </div>
            {portfolio.discipline_name && (
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Дисциплина</span>
                <span className={styles.infoValue}>{portfolio.discipline_name}</span>
              </div>
            )}
            {portfolio.teacher_names && (
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Преподаватель</span>
                <span className={styles.infoValue}>{portfolio.teacher_names}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {files.length > 0 && (
        <div className={styles.materialsSection}>
          <h2 className={styles.materialsTitle}>Дополнительные материалы</h2>
          <div className={styles.tabs}>
            {tabsWithCount.map(tab => (
              <button key={tab.key}
                className={`${styles.tab} ${activeTab === tab.key ? styles.active : ''}`}
                onClick={() => setActiveTab(tab.key)}>
                {tab.label}
              </button>
            ))}
          </div>
          <div className={styles.filesGrid}>
            {filtered.map(f => {
              const type = getFileType(f.original_name);
              const fileUrl = `/uploads/${f.file_path}`;
              const isViewable = type === 'image' || type === 'video';

              return (
                <div key={f.id} className={styles.fileCard}>
                  <div
                    className={`${styles.fileThumb} ${isViewable ? styles.clickable : ''}`}
                    style={{ background: gradients[type] || gradients.other }}
                    onClick={() => isViewable && openLightbox(f)}
                  >
                    <div className={styles.fileThumbInner}>
                      {icons[type] || icons.other}
                      {isViewable && (
                        <span className={styles.fileThumbHint}>нажмите для просмотра</span>
                      )}
                    </div>
                  </div>
                  <div className={styles.fileFooter}>
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div className={styles.fileName}>{f.original_name}</div>
                      <div className={styles.fileMeta}>{formatDate(f.uploaded_at)}</div>
                    </div>
                    <div className={styles.fileActions}>
                      {isViewable && (
                        <button className={styles.downloadIcon}
                          onClick={() => openLightbox(f)} title="Просмотреть">
                          <EyeIcon />
                        </button>
                      )}
                      <a href={fileUrl} download className={styles.downloadIcon} title="Скачать">
                        <DownloadIcon />
                      </a>
                      {isStudent && (
                        <button className={styles.deleteFileBtn}
                          onClick={() => handleDeleteFile(f.id)} title="Удалить">
                          <DeleteIcon />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}