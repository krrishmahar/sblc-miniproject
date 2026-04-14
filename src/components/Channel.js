import React, { useEffect, useState, useRef, useMemo } from 'react';
import PropTypes from 'prop-types';
import firebase from 'firebase/app';
import { useFirestoreQuery } from '../hooks';
// Components
import Message from './Message';

const Channel = ({ user = null }) => {
  const db = firebase.firestore();
  
  // Memoize the query to prevent unnecessary re-subscriptions
  const messagesRef = useMemo(() => db.collection('messages'), [db]);
  const query = useMemo(() => messagesRef.orderBy('createdAt', 'desc').limit(100), [messagesRef]);
  
  const messages = useFirestoreQuery(query);

  const [newMessage, setNewMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  
  // States for file preview
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const inputRef = useRef();
  const bottomListRef = useRef();
  const fileInputRef = useRef();

  const { uid, displayName, photoURL } = user;

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []); // Only focus on mount

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (bottomListRef.current) {
      bottomListRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleOnChange = e => {
    setNewMessage(e.target.value);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds the 5MB limit.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedFile(file);
    
    // Create preview if it's an image
    if (file.type.startsWith('image/')) {
        setPreviewUrl(URL.createObjectURL(file));
    } else if (file.type === 'application/pdf') {
        // Just use a placeholder string to signify it's a PDF
        setPreviewUrl('pdf');
    }
  };

  const cancelFileSelection = () => {
      setSelectedFile(null);
      if (previewUrl && previewUrl !== 'pdf') {
          URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOnSubmit = async e => {
    e.preventDefault();

    const trimmedMessage = newMessage.trim();
    if (!trimmedMessage && !selectedFile) return;

    setIsUploading(true);

    let fileUrl = '';
    
    try {
        if (selectedFile) {
            const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
            const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;

            if (!cloudName || !uploadPreset) {
                alert("Cloudinary configuration is missing from environment variables.");
                setIsUploading(false);
                return;
            }

            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('upload_preset', uploadPreset);
            
            const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData?.error?.message || 'Failed to upload to Cloudinary');
            }

            const data = await response.json();
            fileUrl = data.secure_url;
        }

        // Add new message in Firestore
        await messagesRef.add({
            text: trimmedMessage,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            uid,
            displayName,
            photoURL,
            ...(fileUrl ? {
                fileUrl,
                fileName: selectedFile.name,
                fileType: selectedFile.type,
            } : {})
        });

        // Clear input fields
        setNewMessage('');
        cancelFileSelection();

    } catch (error) {
        console.error("Error creating message:", error);
        alert("Failed to send message. Please check console and ensure Storage/Firestore rules allow uploads.");
    } finally {
        setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-coolDark-500 relative">
      <div className="overflow-auto h-full px-2 pb-32">
        <div className="py-4 max-w-screen-lg mx-auto">
          <div className="border-b dark:border-gray-600 border-gray-200 py-8 mb-4">
            <div className="font-bold text-3xl text-center text-gray-800 dark:text-white">
              <p className="mb-1">Welcome to</p>
              <p className="mb-3 text-primary-500">React FireChat</p>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-center">
              This is the beginning of this chat.
            </p>
          </div>
          <ul className="space-y-2">
            {messages
              ?.sort((first, second) => {
                const firstTimestamp = first?.createdAt?.seconds || 0;
                const secondTimestamp = second?.createdAt?.seconds || 0;
                return firstTimestamp - secondTimestamp;
              })
              ?.map(message => (
                <li key={message.id}>
                  <Message {...message} isMe={message.uid === uid} />
                </li>
              ))}
          </ul>
          <div ref={bottomListRef} />
        </div>
      </div>
      
      <div className="absolute bottom-0 w-full left-0 px-4 pb-6 bg-gradient-to-t from-gray-50 via-gray-50 to-transparent dark:from-coolDark-500 dark:via-coolDark-500 dark:to-transparent pt-12 pointer-events-none">
        <form
          onSubmit={handleOnSubmit}
          className="flex flex-col bg-white dark:bg-coolDark-600 rounded-3xl px-2 py-2 z-10 max-w-screen-lg mx-auto dark:text-white shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-200 dark:border-gray-700 pointer-events-auto transition-all"
        >
          {previewUrl && (
              <div className="relative mb-2 px-3 pt-3">
                  <div className="relative inline-block border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden bg-gray-100 dark:bg-coolDark-400">
                      {previewUrl === 'pdf' ? (
                           <div className="flex items-center justify-center p-6 bg-gray-50 dark:bg-coolDark-600">
                               <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                               </svg>
                               <span className="ml-2 font-medium text-sm max-w-[150px] truncate">{selectedFile?.name}</span>
                           </div>
                      ) : (
                          <img src={previewUrl} alt="Preview" className="h-24 w-auto object-contain bg-gray-800" />
                      )}
                      
                      <button 
                          type="button" 
                          onClick={cancelFileSelection}
                          className="absolute top-1 right-1 bg-gray-900 bg-opacity-60 text-white rounded-full p-1 hover:bg-opacity-80 transition-all focus:outline-none"
                      >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4"viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                      </button>
                  </div>
              </div>
          )}

          <div className="flex flex-row items-center px-2 py-1 w-full">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || selectedFile}
                className="mr-3 p-2 rounded-full text-gray-400 hover:text-primary-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-coolDark-400 focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                title="Attach a file (Image, GIF, PDF under 5MB)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
              </button>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*, .pdf"
                className="hidden"
              />

              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={handleOnChange}
                placeholder={isUploading ? "Sending..." : "Type your message here..."}
                className="flex-1 bg-transparent outline-none disabled:opacity-50 py-2 h-full text-gray-800 dark:text-gray-100 placeholder-gray-400"
                disabled={isUploading}
              />
              <button
                type="submit"
                disabled={(!newMessage && !selectedFile) || isUploading}
                className="ml-2 uppercase font-bold text-sm tracking-widest px-4 py-2 rounded-full text-white bg-primary-500 hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                Send
              </button>
          </div>
        </form>
      </div>
    </div>
  );
};

Channel.propTypes = {
  user: PropTypes.shape({
    uid: PropTypes.string,
    displayName: PropTypes.string,
    photoURL: PropTypes.string,
  }),
};

export default Channel;
