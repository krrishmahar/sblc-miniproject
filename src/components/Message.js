import React from 'react';
import PropTypes from 'prop-types';
import { formatRelative } from 'date-fns';

const formatDate = date => {
  let formattedDate = '';
  if (date) {
    formattedDate = formatRelative(date, new Date());
    formattedDate =
      formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  }
  return formattedDate;
};

// Simple utility to get a background color based on name initial
const getAvatarColor = (name) => {
  const colors = [
    'bg-red-500', 'bg-yellow-500', 'bg-green-500', 'bg-blue-500', 
    'bg-indigo-500', 'bg-purple-500', 'bg-pink-500'
  ];
  if (!name) return colors[0];
  const charCode = name.charCodeAt(0);
  return colors[charCode % colors.length];
};

const Message = ({
  createdAt = null,
  text = '',
  displayName = '',
  photoURL = '',
  fileUrl = '',
  fileName = '',
  fileType = '',
  isMe = false,
}) => {
  if (!text && !fileUrl) return null;

  const initial = displayName ? displayName.charAt(0).toUpperCase() : '?';
  const avatarBg = getAvatarColor(displayName);

  return (
    <div className={`flex items-end mb-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
      {!isMe && (
        <div className="flex-shrink-0 mr-3">
          {photoURL ? (
            <img src={photoURL} alt="Avatar" className="rounded-full w-10 h-10 object-cover shadow-sm" />
          ) : (
            <div className={`flex items-center justify-center rounded-full w-10 h-10 text-white font-bold shadow-sm ${avatarBg}`}>
              {initial}
            </div>
          )}
        </div>
      )}

      <div className={`flex flex-col max-w-[75%] md:max-w-[65%] ${isMe ? 'items-end' : 'items-start'}`}>
        {!isMe && displayName && (
            <div className="flex items-center mb-1 ml-1">
                <span className="text-xs font-semibold text-gray-500 mr-2">{displayName}</span>
                {createdAt?.seconds && (
                    <span className="text-[10px] text-gray-400">
                    {formatDate(new Date(createdAt.seconds * 1000))}
                    </span>
                )}
            </div>
        )}

        <div className={`relative px-4 py-3 shadow border ${
            isMe 
            ? 'bg-primary-500 text-white rounded-2xl rounded-tr-sm border-primary-500' 
            : 'bg-white dark:bg-coolDark-600 text-gray-800 dark:text-gray-100 rounded-2xl rounded-tl-sm border-gray-100 dark:border-coolDark-500'
        }`}>
            {text && <p className="leading-relaxed whitespace-pre-wrap">{text}</p>}
            
            {/* Render Attachments inside the bubble */}
            {fileUrl && fileType?.includes('image') && (
              <div className={`rounded-xl overflow-hidden ${text ? 'pt-2 mt-2 border-t border-black/10 dark:border-white/10' : ''}`}>
                 <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="block w-full">
                  <img src={fileUrl} alt={fileName} className="w-full h-auto object-cover max-h-72 cursor-pointer hover:opacity-90 transition-opacity rounded-lg" />
                 </a>
              </div>
            )}
            
            {fileUrl && fileType === 'application/pdf' && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center p-3 rounded-xl transition-colors ${text ? 'mt-3' : ''} ${
                    isMe ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-50 border border-gray-200 dark:bg-coolDark-700 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-coolDark-500'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-8 w-8 mr-3 flex-shrink-0 ${isMe ? 'text-white' : 'text-red-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <div className="flex flex-col overflow-hidden">
                    <span className={`text-sm font-medium truncate ${isMe ? 'text-white' : 'text-gray-800 dark:text-gray-200'}`}>{fileName}</span>
                    <span className={`text-[10px] mt-0.5 uppercase tracking-wide font-semibold ${isMe ? 'text-primary-200' : 'text-gray-500'}`}>PDF Document</span>
                </div>
              </a>
            )}
        </div>
        
        {isMe && createdAt?.seconds && (
            <span className="text-[10px] text-gray-400 mt-1 mr-1">
            {formatDate(new Date(createdAt.seconds * 1000))}
            </span>
        )}
      </div>
    </div>
  );
};

Message.propTypes = {
  text: PropTypes.string,
  createdAt: PropTypes.shape({
    seconds: PropTypes.number,
  }),
  displayName: PropTypes.string,
  photoURL: PropTypes.string,
  fileUrl: PropTypes.string,
  fileName: PropTypes.string,
  fileType: PropTypes.string,
  isMe: PropTypes.bool,
};

export default Message;
