import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, Clock, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import CriterionService from "@/service/criterionService";

export const ReviewBadge = ({ reviewStatus }) => {
  if (reviewStatus === "APPROVED") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" /> Approved
      </span>
    );
  }
  if (reviewStatus === "REVISION_REQUIRED") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <AlertTriangle className="w-3 h-3" /> Rejected / Revision
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
      <Clock className="w-3 h-3" /> Pending Review
    </span>
  );
};

const computeGroupReviewStatus = (items) => {
  if (items.some((s) => s.reviewStatus === "REVISION_REQUIRED")) {
    return "REVISION_REQUIRED";
  }
  if (items.length > 0 && items.every((s) => s.reviewStatus === "APPROVED")) {
    return "APPROVED";
  }
  return "PENDING";
};

const SubmissionReviewBar = ({
  submission,
  submissions,
  title = "IQAC / DVV Verification",
  isAdmin,
  onReviewed,
}) => {
  const items = React.useMemo(() => {
    if (Array.isArray(submissions)) {
      return submissions.filter((s) => s && s.id);
    }
    return submission?.id ? [submission] : [];
  }, [submission, submissions]);

  const idsKey = items.map((s) => s.id).join(",");
  const existingRemarks =
    items.find((s) => s.reviewerRemarks)?.reviewerRemarks || "";

  const [remarks, setRemarks] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    setRemarks(existingRemarks);
  }, [idsKey, existingRemarks]);

  if (items.length === 0) return null;

  const reviewStatus = computeGroupReviewStatus(items);
  const allSubmitted = items.every(
    (s) => s.isSubmitted || s.status === "SUBMITTED"
  );

  const handleReview = async (nextStatus) => {
    if (nextStatus === "REVISION_REQUIRED" && !remarks.trim()) {
      toast.error("Please enter remarks explaining what needs revision.");
      return;
    }
    setIsUpdating(true);
    try {
      const submissionIds = items.map((s) => s.id);
      const res =
        submissionIds.length === 1
          ? await CriterionService.reviewSubmission(submissionIds[0], {
              reviewStatus: nextStatus,
              reviewerRemarks: remarks.trim(),
            })
          : await CriterionService.reviewSubmissionGroup({
              submissionIds,
              reviewStatus: nextStatus,
              reviewerRemarks: remarks.trim(),
            });

      if (res?.data?.success) {
        toast.success(res.data.message);
        onReviewed?.();
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to update review status");
    } finally {
      setIsUpdating(false);
    }
  };

  // Department HOD View
  if (!isAdmin) {
    if (reviewStatus === "REVISION_REQUIRED") {
      return (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Status: Rejected / Revision Required by IQAC
            </div>
            <ReviewBadge reviewStatus="REVISION_REQUIRED" />
          </div>
          {existingRemarks && (
            <p className="text-xs text-rose-700 leading-relaxed">
              IQAC Remarks: {existingRemarks}
            </p>
          )}
        </div>
      );
    }

    if (reviewStatus === "APPROVED") {
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Status: Approved &amp; Verified by IQAC
          </div>
          <div className="flex items-center gap-2">
            {existingRemarks && (
              <span className="text-[11px] text-emerald-700 truncate max-w-xs">
                Note: {existingRemarks}
              </span>
            )}
            <ReviewBadge reviewStatus="APPROVED" />
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
          <Clock className="w-4 h-4 text-amber-600" />
          {allSubmitted
            ? "Status: Submitted — Pending IQAC Verification"
            : "Status: Draft Saved — Pending Submission & IQAC Review"}
        </div>
        <ReviewBadge reviewStatus="PENDING" />
      </div>
    );
  }

  // Admin / IQAC View
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-slate-700" />
          <span className="text-xs font-bold text-slate-900">{title}</span>
          <ReviewBadge reviewStatus={reviewStatus} />
        </div>
        {!allSubmitted && reviewStatus !== "REVISION_REQUIRED" && (
          <span className="text-[11px] text-slate-500">
            Some sections are still saved as Draft
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold text-slate-600 block">
          Reviewer Remarks (Required if requesting revision)
        </label>
        <textarea
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Add verification notes or specify missing documents..."
          className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 focus:outline-none focus:border-slate-400"
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => handleReview("REVISION_REQUIRED")}
          className="px-3.5 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 disabled:opacity-50"
        >
          Request Revision
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => handleReview("APPROVED")}
          className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white disabled:opacity-50"
        >
          Approve Submission
        </button>
      </div>
    </div>
  );
};

export default SubmissionReviewBar;
