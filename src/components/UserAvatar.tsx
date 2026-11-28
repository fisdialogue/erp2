import React, { useState } from 'react';
import { getInitials } from '../utils/avatarImage';

interface UserAvatarProps {
  nama: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  nama,
  avatarUrl,
  size = 'sm',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(avatarUrl && avatarUrl.startsWith('data:image/') && !imgFailed);

  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 flex items-center justify-center font-semibold select-none border ${
        showImage
          ? 'bg-white border-slate-200'
          : 'bg-teal-700 text-white border-teal-600/40'
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={avatarUrl}
          alt={nama}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(nama)}</span>
      )}
    </div>
  );
};
