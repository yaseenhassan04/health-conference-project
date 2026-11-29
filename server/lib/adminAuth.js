import { NextResponse } from 'next/server';

export function requireAdmin(request) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()
    );
    if (payload.exp && payload.exp * 1000 < Date.now())
      return NextResponse.json({ error: 'Token expired' }, { status: 401 });
    if (payload.role !== 'admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    return null; // OK
  } catch {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}
  
export const isAdminAuthorized = requireAdmin; 
