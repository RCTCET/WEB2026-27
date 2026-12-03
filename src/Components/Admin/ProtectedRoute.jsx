/* eslint-disable react/prop-types */
import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { ShieldAlert } from 'lucide-react';
import SEO from '../SEO';

/**
 * UI-level default-deny route guard aligned with authoritative backend permissions.
 * Backend endpoints still independently enforce RBAC on every API request.
 */
const ProtectedRoute = ({
  children,
  requiredPermission = null,
  requireActiveMember = false,
  allowAuthenticated = false,
}) => {
  const { admin, hasPermission, loading } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Default-deny unless route explicitly permits all authenticated users, active roster members, OR names a permission
  const hasPermissionAccess = allowAuthenticated
    ? true
    : requiredPermission
    ? hasPermission(requiredPermission)
    : requireActiveMember
    ? Boolean(admin.isActiveMember)
    : false;

  const hasAccess = hasPermissionAccess && (!requireActiveMember || Boolean(admin.isActiveMember));

  if (!hasAccess) {
    const inactiveMemberMessage =
      requireActiveMember && !admin.isActiveMember
        ? 'Your account does not currently hold ACTIVE RCTCET roster membership. Former/alumni or unapproved accounts cannot access the member portal.'
        : null;
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <SEO title="Access Denied" />
        <div className="bg-danger/10 p-6 rounded-full mb-6">
          <ShieldAlert className="text-danger w-16 h-16" />
        </div>
        <h1 className="text-4xl font-black text-foreground mb-4">Access Denied</h1>
        <p className="text-foreground/60 max-w-md mb-8">
          {inactiveMemberMessage || (
            <>
              You do not have the required permissions to view this page. Your current role is{' '}
              <strong>{admin.position || 'GBM'}</strong>.
            </>
          )}
        </p>
        <button
          onClick={() => window.history.back()}
          className="px-6 py-3 bg-white/10 hover:bg-white/20 text-foreground font-semibold rounded-xl transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
