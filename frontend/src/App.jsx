
import { useEffect, useMemo, useRef, useState } from "react";

import {
  Cloud,
  LayoutDashboard,
  FolderOpen,
  Upload,
  Search,
  RefreshCw,
  FileText,
  FileImage,
  FileSpreadsheet,
  FileArchive,
  File,
  Eye,
  CheckCircle2,
  Clock3,
  AlertCircle,
  HardDrive,
  ArrowUpRight,
  ArrowDownToLine,
  MapPin,
  X,
  Menu,
  ShieldCheck,
  CloudUpload,
  Activity,
  Server,
  ChevronRight
} from "lucide-react";

import "./App.css";

const API = import.meta.env.VITE_API_URL;

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [dragging, setDragging] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const fileInputRef = useRef(null);

  // Fetch files from S3 through Node.js
  const fetchFiles = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API}/api/files`);

      if (!response.ok) {
        throw new Error("Unable to fetch files");
      }

      const data = await response.json();

      setFiles(Array.isArray(data) ? data : []);

    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  // Notification message
  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  // Select file
  const selectFile = (file) => {
    if (!file) return;

    setSelectedFile(file);
    setMessage("");
  };

  // Upload file
  const handleUpload = async () => {
    if (!selectedFile) {
      showMessage("Please select a file first.", "error");
      return;
    }

    try {
      setUploading(true);
      setMessage("");

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `${API}/api/files/upload`,
        {
          method: "POST",
          body: formData
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "File upload failed"
        );
      }

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      showMessage(
        "Your file has been uploaded successfully!"
      );

      await fetchFiles();

    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setUploading(false);
    }
  };

  // View file through temporary S3 URL
  const handleView = async (key) => {
    try {
      const response = await fetch(
        `${API}/api/files/view?key=${encodeURIComponent(key)}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to open file"
        );
      }

      window.open(
        result.url,
        "_blank",
        "noopener,noreferrer"
      );

    } catch (error) {
      showMessage(error.message, "error");
    }
  };

  // File size formatting
  const formatSize = (bytes = 0) => {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }

    if (bytes < 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  // File type icon
  const getFileIcon = (filename) => {
    const extension = filename.split(".").pop().toLowerCase();

    if (["jpg", "jpeg", "png", "gif", "webp"].includes(extension)) {
      return <FileImage />;
    }

    if (["xls", "xlsx", "csv"].includes(extension)) {
      return <FileSpreadsheet />;
    }

    if (["zip", "rar", "7z"].includes(extension)) {
      return <FileArchive />;
    }

    if (["pdf", "doc", "docx", "txt"].includes(extension)) {
      return <FileText />;
    }

    return <File />;
  };

  // Replication status
  const getStatus = (status) => {
    switch (status) {
      case "COMPLETED":
        return (
          <span className="status completed">
            <CheckCircle2 size={15} />
            Replicated
          </span>
        );

      case "PENDING":
        return (
          <span className="status pending">
            <Clock3 size={15} />
            Pending
          </span>
        );

      case "FAILED":
        return (
          <span className="status failed">
            <AlertCircle size={15} />
            Failed
          </span>
        );

      default:
        return (
          <span className="status unknown">
            <Clock3 size={15} />
            Checking
          </span>
        );
    }
  };

  // Dashboard statistics
  const totalSize = files.reduce(
    (total, file) => total + (Number(file.size) || 0),
    0
  );

  const replicatedCount = files.filter(
    file => file.replicationStatus === "COMPLETED"
  ).length;

  const pendingCount = files.filter(
    file => file.replicationStatus === "PENDING"
  ).length;

  const failedCount = files.filter(
    file => file.replicationStatus === "FAILED"
  ).length;

  // Search and filter
  const filteredFiles = useMemo(() => {
    return files.filter(file => {
      const matchesSearch = file.key
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "ALL" ||
        file.replicationStatus === filter;

      return matchesSearch && matchesFilter;
    });
  }, [files, search, filter]);

  // Drag and drop
  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);

    if (e.dataTransfer.files.length > 0) {
      selectFile(e.dataTransfer.files[0]);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="app-layout">

      {/* SIDEBAR */}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="logo">
          <div className="logo-icon">
            <Cloud size={25} />
          </div>

          <div>
            <h2>CloudVault</h2>
            <span>Cloud Storage Platform</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">
          WORKSPACE
        </div>

        <nav className="sidebar-nav">

          <a href="#overview" className="nav-item active"
            onClick={() => setSidebarOpen(false)}>
            <LayoutDashboard size={19} />
            Overview
          </a>

          <a href="#files" className="nav-item"
            onClick={() => setSidebarOpen(false)}>
            <FolderOpen size={19} />
            My Files
            <span className="nav-count">{files.length}</span>
          </a>

          <a href="#upload" className="nav-item"
            onClick={() => setSidebarOpen(false)}>
            <CloudUpload size={19} />
            Upload Files
          </a>

        </nav>

        <div className="sidebar-label infrastructure-label">
          INFRASTRUCTURE
        </div>

        <div className="region-card">

          <div className="region-card-heading">
            <Server size={17} />
            AWS REGIONS
          </div>

          <div className="region-point">
            <span className="region-dot green-dot"></span>
            <div>
              <strong>Mumbai</strong>
              <small>Source Region</small>
            </div>
            <span className="region-live">LIVE</span>
          </div>

          <div className="region-line"></div>

          <div className="region-point">
            <span className="region-dot blue-dot"></span>
            <div>
              <strong>Singapore</strong>
              <small>Destination Region</small>
            </div>
          </div>

          <div className="replication-note">
            <ShieldCheck size={15} />
            Cross-region replication
          </div>

        </div>

        <div className="sidebar-bottom">
          <div className="security-box">
            <ShieldCheck size={21} />

            <div>
              <strong>Secure Storage</strong>
              <p>Powered by Amazon S3</p>
            </div>
          </div>

          <div className="sidebar-footer">
            CLOUDVAULT © 2026
          </div>
        </div>

      </aside>

      {/* MAIN AREA */}

      <main className="main-content" id="overview">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="topbar-left">

            <button
              className="menu-button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="breadcrumb">
                Workspace <ChevronRight size={13} /> Overview
              </p>

              <h3>Dashboard</h3>
            </div>

          </div>

          <div className="topbar-right">

            <div className="connection-status">
              <span></span>
              AWS Connected
            </div>

            <div className="profile">
              <Cloud size={19} />
            </div>

          </div>

        </header>

        <div className="dashboard-content">

          {/* WELCOME */}

          <section className="welcome-section">

            <div>
              <p className="welcome-tag">
                <Activity size={15} />
                CLOUD STORAGE OVERVIEW
              </p>

              <h1>Your files, <span>everywhere.</span></h1>

              <p className="welcome-description">
                Manage your files and monitor their replication
                across AWS regions from one place.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={fetchFiles}
              disabled={loading}
            >
              <RefreshCw
                size={17}
                className={loading ? "spinning" : ""}
              />
              Refresh Data
            </button>

          </section>

          {/* STATISTICS */}

          <section className="stats-grid">

            <div className="stat-card">

              <div className="stat-top">
                <span>Total Files</span>
                <div className="stat-icon purple">
                  <FolderOpen size={20} />
                </div>
              </div>

              <h2>{files.length}</h2>
              <p>Files stored in Mumbai</p>

            </div>

            <div className="stat-card">

              <div className="stat-top">
                <span>Storage Used</span>
                <div className="stat-icon blue">
                  <HardDrive size={20} />
                </div>
              </div>

              <h2>{formatSize(totalSize)}</h2>
              <p>Total uploaded file size</p>

            </div>

            <div className="stat-card">

              <div className="stat-top">
                <span>Replicated</span>
                <div className="stat-icon green">
                  <CheckCircle2 size={20} />
                </div>
              </div>

              <h2>{replicatedCount}</h2>
              <p>Successfully replicated</p>

            </div>

            <div className="stat-card">

              <div className="stat-top">
                <span>Pending / Failed</span>
                <div className="stat-icon orange">
                  <Clock3 size={20} />
                </div>
              </div>

              <h2>{pendingCount + failedCount}</h2>
              <p>{pendingCount} pending · {failedCount} failed</p>

            </div>

          </section>

          {/* REGIONAL REPLICATION OVERVIEW */}

          <section className="replication-panel">

            <div className="replication-info">

              <div className="replication-icon">
                <Cloud size={25} />
              </div>

              <div>
                <h3>Cross-Region Replication</h3>
                <p>
                  Your uploaded files are managed through
                  Amazon S3 replication.
                </p>
              </div>

            </div>

            <div className="replication-route">

              <div className="route-location">
                <MapPin size={17} />
                <div>
                  <strong>ap-south-1</strong>
                  <span>Mumbai · Source</span>
                </div>
              </div>

              <div className="route-arrow">
                <span></span>
                <ArrowUpRight size={19} />
              </div>

              <div className="route-location">
                <MapPin size={17} />
                <div>
                  <strong>ap-southeast-1</strong>
                  <span>Singapore · Destination</span>
                </div>
              </div>

            </div>

            <div className="replication-total">
              <strong>{replicatedCount}/{files.length}</strong>
              <span>Replicated</span>
            </div>

          </section>

          {/* UPLOAD SECTION */}

          <section className="upload-section" id="upload">

            <div className="section-title">
              <div>
                <h2>Upload New File</h2>
                <p>Add a file to your cloud storage.</p>
              </div>

              <span className="upload-badge">
                <CloudUpload size={15} />
                S3 Mumbai
              </span>
            </div>

            <div
              className={`drop-zone ${dragging ? "drag-active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >

              <input
                ref={fileInputRef}
                id="fileInput"
                type="file"
                hidden
                onChange={(e) => selectFile(e.target.files[0])}
              />

              <div className="upload-icon">
                <Upload size={27} />
              </div>

              <h3>
                Drag and drop your files here
              </h3>

              <p>
                or choose a file from your computer
              </p>

              <button
                className="browse-button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                Browse Files
              </button>

              {selectedFile && (

                <div className="selected-file">

                  <div className="selected-file-info">
                    <FileText size={19} />

                    <div>
                      <strong>{selectedFile.name}</strong>
                      <small>{formatSize(selectedFile.size)}</small>
                    </div>
                  </div>

                  <button
                    className="remove-file"
                    onClick={clearSelection}
                    disabled={uploading}
                  >
                    <X size={17} />
                  </button>

                </div>

              )}

              <button
                className="upload-submit"
                onClick={handleUpload}
                disabled={uploading || !selectedFile}
              >
                <CloudUpload size={18} />
                {uploading ? "Uploading..." : "Upload to Cloud"}
                {!uploading && <ArrowUpRight size={16} />}
              </button>

              <small className="upload-hint">
                Your file will be uploaded to Amazon S3 Mumbai.
              </small>

            </div>

          </section>

          {/* NOTIFICATION */}

          {message && (

            <div className={`notification ${messageType}`}>

              {messageType === "success"
                ? <CheckCircle2 size={19} />
                : <AlertCircle size={19} />
              }

              <span>{message}</span>

              <button onClick={() => setMessage("")}>
                <X size={17} />
              </button>

            </div>

          )}

          {/* FILE MANAGEMENT */}

          <section className="files-section" id="files">

            <div className="section-title files-heading">

              <div>
                <h2>My Files</h2>
                <p>
                  Manage and monitor your uploaded files.
                </p>
              </div>

              <div className="file-count">
                {filteredFiles.length} FILES
              </div>

            </div>

            {/* SEARCH + FILTER */}

            <div className="file-toolbar">

              <div className="search-box">
                <Search size={19} />

                <input
                  type="text"
                  placeholder="Search your files..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {search && (
                  <button onClick={() => setSearch("")}>
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="filter-buttons">

                {[
                  { label: "All Files", value: "ALL" },
                  { label: "Replicated", value: "COMPLETED" },
                  { label: "Pending", value: "PENDING" },
                  { label: "Failed", value: "FAILED" }
                ].map(item => (

                  <button
                    key={item.value}
                    className={filter === item.value ? "filter-active" : ""}
                    onClick={() => setFilter(item.value)}
                  >
                    {item.label}
                  </button>

                ))}

              </div>

            </div>

            {/* FILE TABLE */}

            <div className="file-table-container">

              {loading ? (

                <div className="loading-state">
                  <RefreshCw className="spinning" size={25} />
                  <p>Loading your files...</p>
                </div>

              ) : filteredFiles.length === 0 ? (

                <div className="empty-state">

                  <div className="empty-icon">
                    <FolderOpen size={35} />
                  </div>

                  <h3>
                    {files.length === 0
                      ? "Your storage is empty"
                      : "No matching files found"
                    }
                  </h3>

                  <p>
                    {files.length === 0
                      ? "Upload your first file to get started."
                      : "Try changing your search or filter."
                    }
                  </p>

                </div>

              ) : (

                <table className="file-table">

                  <thead>
                    <tr>
                      <th>FILE NAME</th>
                      <th>SIZE</th>
                      <th>REGION</th>
                      <th>REPLICATION STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredFiles.map(file => (

                      <tr key={file.key}>

                        <td>
                          <div className="file-name-cell">

                            <div className="file-type-icon">
                              {getFileIcon(file.key)}
                            </div>

                            <div className="file-name-text">
                              <strong>{file.key.split("/").pop()}</strong>
                              <small>{file.key}</small>
                            </div>

                          </div>
                        </td>

                        <td className="size-cell">
                          {formatSize(file.size)}
                        </td>

                        <td>
                          <span className="region-tag">
                            <MapPin size={13} />
                            Mumbai
                          </span>
                        </td>

                        <td>
                          {getStatus(file.replicationStatus)}
                        </td>

                        <td>
                          <button
                            className="view-button"
                            onClick={() => handleView(file.key)}
                          >
                            <Eye size={16} />
                            View
                          </button>
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              )}

            </div>

            {/* TABLE FOOTER */}

            <div className="table-footer">
              <span>
                Showing {filteredFiles.length} of {files.length} files
              </span>

              <span>
                <ShieldCheck size={15} />
                Secured by Amazon S3
              </span>
            </div>

          </section>

          {/* FOOTER */}

          <footer className="main-footer">
            <div>
              <Cloud size={18} />
              <strong>CloudVault</strong>
            </div>

            <p>
              Powered by Amazon S3 Cross-Region Replication
            </p>
          </footer>

        </div>

      </main>

    </div>
  );
}

export default App;