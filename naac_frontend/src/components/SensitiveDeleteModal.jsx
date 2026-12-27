import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";

const DependencyListBlock = ({ title, items = [], renderLabel, actionLabel, onAction }) => {
  if (!items || items.length === 0) return null;
  return (
    <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.25px] text-[#1A1C1A]">
          {title} ({items.length})
        </span>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="text-xs font-semibold text-[#012D1D] hover:underline cursor-pointer"
          >
            {actionLabel} →
          </button>
        )}
      </div>
      <ul className="max-h-32 overflow-y-auto flex flex-col gap-1.5 pr-1">
        {items.map((item) => (
          <li
            key={item.id}
            className="text-xs text-[#1A1C1A] bg-white border border-[#C1C8C2] rounded-[8px] px-3 py-1.5 flex items-center justify-between gap-2"
          >
            <span className="truncate font-medium">{renderLabel(item)}</span>
            {item.code && (
              <span className="font-mono text-[11px] text-[#414844] shrink-0">
                {item.code}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

const SensitiveDeleteModal = ({
  open,
  onClose,
  entityType,
  entity,
  fetchDependencies,
  onConfirmDelete,
  onNavigate,
}) => {
  const [isChecking, setIsChecking] = useState(false);
  const [deps, setDeps] = useState(null);
  const [checkError, setCheckError] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!open || !entity?.id) return;
    let active = true;
    setIsChecking(true);
    setDeps(null);
    setCheckError("");
    setPassword("");
    setShowPassword(false);
    setDeleteError("");

    fetchDependencies(entity.id)
      .then((res) => {
        if (!active) return;
        if (res?.data?.success) {
          setDeps(res.data.data);
        } else {
          setCheckError(
            res?.data?.message || "Could not verify dependencies."
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        setCheckError(
          err?.data?.message || "Failed to check dependencies before delete."
        );
      })
      .finally(() => {
        if (active) setIsChecking(false);
      });

    return () => {
      active = false;
    };
  }, [open, entity?.id, fetchDependencies]);

  if (!open || !entity) return null;

  const canDelete = Boolean(deps?.canDelete);

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!canDelete) return;
    if (!password.trim()) {
      setDeleteError("Please enter your account password to confirm.");
      return;
    }

    setDeleteError("");
    setIsDeleting(true);
    try {
      await onConfirmDelete(entity.id, password);
      onClose();
    } catch (err) {
      setDeleteError(
        err?.data?.message ||
          err?.message ||
          "Password verification failed or deletion blocked."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1C1A]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sensitive-delete-title"
    >
      <section className="w-full max-w-lg rounded-[24px] bg-white border border-[#C1C8C2] shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <header className="px-6 sm:px-8 py-5 border-b border-[#C1C8C2] bg-[#F3F4F1] flex items-start justify-between gap-4 shrink-0">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FFDAD6] text-[#93000A] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sensitive Action</span>
            </span>
            <h2
              id="sensitive-delete-title"
              className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-semibold text-[#1A1C1A]"
            >
              Delete {entityType}: {entity.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#414844] hover:bg-[#E8E8E5] hover:text-[#1A1C1A] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Body */}
        <div className="p-6 sm:p-8 flex flex-col gap-5 overflow-y-auto">
          {isChecking ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-sm text-[#414844]">
              <Loader2 className="w-6 h-6 animate-spin text-[#012D1D]" />
              <span>Checking linked dependencies and impact...</span>
            </div>
          ) : checkError ? (
            <div className="rounded-[12px] bg-[#FFDAD6] border border-[#BA1A1A]/30 p-4 text-xs text-[#93000A] font-medium">
              {checkError}
            </div>
          ) : !canDelete ? (
            <div className="flex flex-col gap-4">
              <div className="rounded-[12px] bg-[#FFDAD6] border border-[#BA1A1A]/30 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#93000A] shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold text-[#93000A]">
                    Deletion Blocked — Dependencies Found
                  </span>
                  <p className="text-xs leading-relaxed text-[#93000A]">
                    Direct deletion is disabled because deleting this{" "}
                    {entityType.toLowerCase()} would affect or cascade-delete
                    the linked records below. Please reassign or remove them
                    first.
                  </p>
                </div>
              </div>

              {/* School Dependencies */}
              <DependencyListBlock
                title="Linked Academic Departments"
                items={deps?.departments}
                renderLabel={(d) => d.name}
                actionLabel={onNavigate ? "Manage Departments" : undefined}
                onAction={
                  onNavigate
                    ? () => {
                        onClose();
                        onNavigate("/dashboard/departments");
                      }
                    : undefined
                }
              />

              <DependencyListBlock
                title="Linked Academic Sections"
                items={deps?.sections}
                renderLabel={(s) => s.name}
                actionLabel={onNavigate ? "Manage Sections" : undefined}
                onAction={
                  onNavigate
                    ? () => {
                        onClose();
                        onNavigate("/dashboard/sections");
                      }
                    : undefined
                }
              />

              {/* Department Dependencies */}
              <DependencyListBlock
                title="Linked Programmes"
                items={deps?.programs}
                renderLabel={(p) => p.name}
              />
              <DependencyListBlock
                title="Linked Courses"
                items={deps?.courses}
                renderLabel={(c) => c.name}
              />
              <DependencyListBlock
                title="Linked Faculty Members"
                items={deps?.faculties}
                renderLabel={(f) =>
                  `${f.name}${f.designation ? ` (${f.designation})` : ""}`
                }
              />

              {(deps?.submissionsCount > 0 ||
                deps?.tempSubmissionsCount > 0) && (
                <div className="rounded-[12px] bg-[#FFEDE5] border border-[#9B4500]/30 p-4 flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-[0.25px] text-[#682C00]">
                    NAAC Criterion Submissions Linked
                  </span>
                  <p className="text-xs text-[#682C00]">
                    {deps.submissionsCount || 0} approved submission(s) and{" "}
                    {deps.tempSubmissionsCount || 0} pending/draft
                    submission(s) exist for this department.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <form
              id="confirm-sensitive-delete-form"
              onSubmit={handleConfirm}
              className="flex flex-col gap-5"
              noValidate
            >
              <div className="rounded-[12px] bg-[#FFEDE5] border border-[#9B4500]/25 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#9B4500] shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1 text-xs text-[#682C00]">
                  <span className="font-semibold text-sm">
                    No blocking dependencies found
                  </span>
                  <p>
                    Deleting <strong>{entity.name}</strong> is permanent and
                    cannot be undone.
                    {deps?.loginEmail && (
                      <>
                        {" "}
                        Its portal login account (
                        <span className="font-mono font-semibold">
                          {deps.loginEmail}
                        </span>
                        ) will also be permanently removed.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="confirm-delete-password"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                >
                  <Lock className="w-3.5 h-3.5 text-[#012D1D]" />
                  <span>Enter Your Account Password to Confirm *</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    id="confirm-delete-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your logged-in password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (deleteError) setDeleteError("");
                    }}
                    disabled={isDeleting}
                    className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] pl-4 pr-11 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#BA1A1A] focus:ring-1 focus:ring-[#BA1A1A] focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#1A1C1A] absolute right-2 cursor-pointer"
                  >
                    {showPassword ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {deleteError && (
                  <p className="text-xs font-medium text-[#BA1A1A]">
                    {deleteError}
                  </p>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-full bg-white border border-[#C1C8C2] text-[#1A1C1A] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#E8E8E5] cursor-pointer"
          >
            {canDelete ? "Cancel" : "Close"}
          </button>

          {!isChecking && !checkError && canDelete && (
            <button
              type="submit"
              form="confirm-sensitive-delete-form"
              disabled={isDeleting || !password.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#BA1A1A] hover:bg-[#93000A] text-white px-6 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>Confirm Delete</span>
                </>
              )}
            </button>
          )}
        </footer>
      </section>
    </div>
  );
};

export default SensitiveDeleteModal;
