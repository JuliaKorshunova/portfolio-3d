import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Spinner from '../../components/ui/Spinner/Spinner';

export default function LtiLogin() {
  const [searchParams] = useSearchParams();
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get('token');
    const needGroup = searchParams.get('needGroup');
    const discipline = searchParams.get('discipline');

    if (token) {
      loginWithToken(token).then(() => {
        if (needGroup === 'true') {
          navigate(`/select-group?discipline=${encodeURIComponent(discipline || '')}`, { replace: true });
        } else {
          navigate('/home', { replace: true });
        }
      });
    } else {
      navigate('/login', { replace: true });
    }
  }, []);

  return (
    <div className="loading-center">
      <Spinner />
    </div>
  );
}