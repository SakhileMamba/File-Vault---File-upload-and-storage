import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase.js";
import { formatFileSize, formatUploadDate, getFriendlyError, MAX_FILE_SIZE } from "./fileUtils.js";

export default function FileLibrary({ user, onSignOut, signOutError }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadCount, setUploadCount] = useState({ done: 0, total: 0 });
  const [dragActive, setDragActive] = useState(false);
  const [editingFileId, setEditingFileId] = useState(null);
  const [editedName, setEditedName] = useState("");
  const fileInputRef = useRef(null);
  const loadFiles = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);

    const { data, error } = await supabase
      .from("user_files")
      .select("id, file_name, object_path, file_size, content_type, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setLoadError(getFriendlyError(error));
      setLoading(false);
      return;
    }

    // Keep database column names out of the display components.
    setFiles((data ?? []).map((row) => ({
      id: row.id,
      name: row.file_name,
      storagePath: row.object_path,
      size: Number(row.file_size),
      contentType: row.content_type,
      createdAt: row.created_at,
    })));
    setLoadError("");
    setLoading(false);
  }, [user.id]);

  useEffect(() => {
    void loadFiles(true);
  }, [loadFiles]);

  // Search is kept in the browser because the signed-in user's list is small.
  const visibleFiles = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
    if (!normalizedSearch) return files;

    return files.filter((file) => file.name.toLocaleLowerCase().includes(normalizedSearch));
  }, [files, searchTerm]);

  async function uploadFiles(fileList) {
    if (uploading) return;
    const selectedFiles = Array.from(fileList ?? []);
    if (selectedFiles.length === 0) return;

    const oversizedFile = selectedFiles.find((file) => file.size > MAX_FILE_SIZE);
    if (oversizedFile) {
      setActionError(`${oversizedFile.name} is over the 25 MB per-file limit.`);
      return;
    }

    setActionError("");
    setUploading(true);
    setUploadCount({ done: 0, total: selectedFiles.length });

    try {
      for (const file of selectedFiles) {
        const fileId = crypto.randomUUID();
        const storagePath = `${user.id}/${fileId}/${encodeURIComponent(file.name)}`;
        const contentType = file.type || "application/octet-stream";
        const { error: uploadError } = await supabase.storage
          .from("user-files")
          .upload(storagePath, file, { contentType, upsert: false });
        if (uploadError) throw uploadError;

        try {
          // Store searchable details separately from the bytes in the private bucket.
          const { error: recordError } = await supabase.from("user_files").insert({
            user_id: user.id,
            file_name: file.name,
            object_path: storagePath,
            file_size: file.size,
            content_type: contentType,
          });
          if (recordError) throw recordError;
        } catch (error) {
          // Remove the object if saving its database record failed.
          await supabase.storage.from("user-files").remove([storagePath]);
          throw error;
        }

        setUploadCount((count) => ({ ...count, done: count.done + 1 }));
      }
    } catch (error) {
      setActionError(getFriendlyError(error));
    } finally {
      setUploading(false);
      setUploadCount({ done: 0, total: 0 });
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadFiles();
    }
  }

  async function handleDownload(file) {
    setActionError("");

    try {
      const { data, error } = await supabase.storage.from("user-files").download(file.storagePath);
      if (error) throw error;

      const url = URL.createObjectURL(data);
      const downloadLink = document.createElement("a");
      downloadLink.href = url;
      downloadLink.download = file.name;
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      setActionError(getFriendlyError(error));
    }
  }

  async function handleDelete(file) {
    if (!window.confirm(`Delete “${file.name}” from your vault?`)) return;
    setActionError("");

    try {
      // Remove the owner's stored object and its matching database row.
      const { error: storageError } = await supabase.storage
        .from("user-files")
        .remove([file.storagePath]);
      if (storageError) throw storageError;

      const { error: recordError } = await supabase
        .from("user_files")
        .delete()
        .eq("id", file.id)
        .eq("user_id", user.id);
      if (recordError) throw recordError;
      setFiles((currentFiles) => currentFiles.filter((item) => item.id !== file.id));
    } catch (error) {
      setActionError(getFriendlyError(error));
    }
  }

  function startRename(file) {
    setEditingFileId(file.id);
    setEditedName(file.name);
    setActionError("");
  }

  async function saveRename(file) {
    const nextName = editedName.trim();
    if (!nextName) {
      setActionError("A file name cannot be empty.");
      return;
    }

    try {
      const { error } = await supabase
        .from("user_files")
        .update({ file_name: nextName })
        .eq("id", file.id)
        .eq("user_id", user.id);
      if (error) throw error;
      setFiles((currentFiles) => currentFiles.map((item) => (
        item.id === file.id ? { ...item, name: nextName } : item
      )));
      setEditingFileId(null);
      setEditedName("");
      setActionError("");
    } catch (error) {
      setActionError(getFriendlyError(error));
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragActive(false);
    void uploadFiles(event.dataTransfer.files);
  }

  const totalBytes = files.reduce((total, file) => total + (file.size || 0), 0);

  return (
    <main className="page-shell library-page">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="File Vault home">
          <span className="brand-mark small-mark" aria-hidden="true">FV</span>
          <span>File Vault</span>
        </a>
        <div className="account-actions">
          <span className="account-email">{user.email}</span>
          <button className="button button-quiet" type="button" onClick={onSignOut}>Sign out</button>
        </div>
      </header>

      <section className="library-content">
        <div className="welcome-row">
          <div>
            <h1>Your files</h1>
          </div>
          <div className="library-summary" aria-label={`${files.length} files, ${formatFileSize(totalBytes)} used`}>
            <strong>{files.length}</strong>
            <span>{files.length === 1 ? "file saved" : "files saved"}</span>
            <span className="summary-divider" aria-hidden="true">·</span>
            <span>{formatFileSize(totalBytes)} total</span>
          </div>
        </div>

        <section
          className={`upload-box${dragActive ? " is-dragging" : ""}`}
          onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setDragActive(false);
          }}
          onDrop={handleDrop}
          aria-label="File upload area"
        >
          <input
            ref={fileInputRef}
            className="visually-hidden"
            type="file"
            multiple
            onChange={(event) => void uploadFiles(event.target.files)}
            aria-label="Choose files to upload"
          />
          <div className="upload-icon" aria-hidden="true">↑</div>
          <div className="upload-copy">
            <h2>{uploading ? "Saving your files…" : "Add files to your vault"}</h2>
            <p className="muted">
              {uploading
                ? `Uploaded ${uploadCount.done} of ${uploadCount.total}`
                : "Drag and drop here, or choose files from your device."}
            </p>
            <span className="upload-limit">Up to 25 MB per file</span>
          </div>
          <button
            className="button button-primary"
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? "Uploading…" : "Choose files"}
          </button>
        </section>

        {(actionError || loadError || signOutError) && (
          <p className="inline-error page-error" role="alert">{actionError || loadError || signOutError}</p>
        )}

        <section className="files-section" aria-labelledby="files-heading">
          <div className="section-heading">
            <div>
              <h2 id="files-heading">Your files</h2>
            </div>
            <label className="search-field">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search files"
                aria-label="Search files by name"
              />
            </label>
          </div>

          <div className="file-list">
            <div className="file-list-header" aria-hidden="true">
              <span>Name</span><span>Type</span><span>Size</span><span>Uploaded</span><span>Actions</span>
            </div>
            {loading ? (
              <p className="list-message">Loading your files…</p>
            ) : visibleFiles.length > 0 ? (
              visibleFiles.map((file) => (
                <article className="file-row" key={file.id}>
                  <div className="file-name-cell">
                    <span className="file-icon" aria-hidden="true">▤</span>
                    {editingFileId === file.id ? (
                      <input
                        className="rename-input"
                        aria-label={`Rename ${file.name}`}
                        value={editedName}
                        onChange={(event) => setEditedName(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void saveRename(file);
                          if (event.key === "Escape") setEditingFileId(null);
                        }}
                        autoFocus
                      />
                    ) : (
                      <span className="file-name" title={file.name}>{file.name}</span>
                    )}
                  </div>
                  <span className="file-detail file-type" title={file.contentType || "Unknown type"}>
                    {file.contentType || "Unknown type"}
                  </span>
                  <span className="file-detail file-size">{formatFileSize(file.size || 0)}</span>
                  <span className="file-detail file-date">{formatUploadDate(file.createdAt)}</span>
                  <div className="file-actions">
                    {editingFileId === file.id ? (
                      <>
                        <button className="text-button" type="button" onClick={() => void saveRename(file)}>Save</button>
                        <button className="text-button muted-button" type="button" onClick={() => setEditingFileId(null)}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className="text-button" type="button" onClick={() => void handleDownload(file)}>Download</button>
                        <button className="text-button muted-button" type="button" onClick={() => startRename(file)}>Rename</button>
                        <button className="text-button delete-button" type="button" onClick={() => void handleDelete(file)}>Delete</button>
                      </>
                    )}
                  </div>
                </article>
              ))
            ) : files.length === 0 ? (
              <div className="list-message empty-state">
                <span className="empty-icon" aria-hidden="true">▧</span>
                <strong>No files yet</strong>
                <span>Choose a file above to get started.</span>
              </div>
            ) : (
              <div className="list-message empty-state">
                <strong>No matching files</strong>
                <span>Try a different search.</span>
              </div>
            )}
          </div>
        </section>

      </section>
    </main>
  );
}
