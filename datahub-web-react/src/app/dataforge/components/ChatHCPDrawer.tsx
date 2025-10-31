import { CloseSquareOutlined } from '@ant-design/icons';
import { SearchGPTChatPlugin } from '@uhg-hcp-data-platform/searchgpt-chat-plugin';
import { Drawer } from 'antd';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import React, { useEffect, useState } from 'react';

import { useGetChatHcpSettings } from '@src/app/settings/features/useGetChatHcpSettings';
import { useGetAuthenticatedUser } from '@src/app/useGetAuthenticatedUser';

const ChatHCPDrawer: React.FC<{ open: boolean; onClose: () => void; productName?: string }> = ({
    open,
    onClose,
    productName,
}) => {
    const user = useGetAuthenticatedUser();
    const userInfo = {
        mailNickname: user?.corpUser?.info?.fullName || '',
        employeeId:
            user?.corpUser?.properties?.customProperties?.find((prop) => prop.key === 'employeeID')?.value || '',
        mail: user?.corpUser?.info?.email || '',
        city: '',
        department: user?.corpUser?.info?.departmentName || '',
        country: user?.corpUser?.info?.countryCode || '',
        jobTitle: user?.corpUser?.info?.title || '',
    };

    const enableAIsearchWithLanggraphFlag = user?.platformPrivileges?.enableAIsearchWithLanggraph;

    const { data } = useGetChatHcpSettings();
    const chatHost = data?.chatHCPSettings?.chatHcpHost || '';
    const channelSizeFlag = chatHost !== undefined ? chatHost?.split(',').length > 1 : false;
    const hostname = window.location.hostname === 'localhost' ? 'http://localhost:8080' : '';
    const chatHostApiUrl = enableAIsearchWithLanggraphFlag && channelSizeFlag ? chatHost?.split(',')[1] : chatHost?.split(',')[0];
    const catalogChannel = data?.chatHCPSettings?.catalogChannel || '';
    const catalogAppName = data?.chatHCPSettings?.catalogAppName || 'CatalogAI';
    const [session, setSession] = useState<string | null>(null);

    useEffect(() => {
        if (open) {
            if (session) {
                const decodedToken = jwtDecode<{ exp: number }>(session);
                const expirationTime = new Date(decodedToken.exp * 1000);
                const currentTime = new Date();
                if (currentTime < expirationTime) {
                    console.log('Using stored token');
                    setSession(session);
                } else {
                    console.log('Stored token expired. Fetching new token...');
                    fetchTokenFromSession().then((token) => {
                        setSession(token);
                    });
                }
            } else {
                console.log('Stored token not found. Fetching new token...');
                fetchTokenFromSession().then((token) => {
                    setSession(token);
                });
            }
        }
    }, [open]);

    const fetchTokenFromSession = async () => {
        try {
            const response = await axios.get(`${hostname}/api/session/get`, { withCredentials: true });
            return response.data?.sessionValue;
        } catch (error) {
            console.error('Failed to fetch token from session:', error);
        }
    };

    return (
        <Drawer
            id="searchGPT-chat-plugin-drawer"
            placement="right"
            closable
            onClose={onClose}
            open={open}
            width={560}
            headerStyle={{ padding: '0px', margin: '0px' }}
            bodyStyle={{ padding: '0px', margin: '0px' }}
            closeIcon={false}
            style={{ height: '100vh', marginTop: '65px', padding: '0px' }}
        >
            <CloseSquareOutlined
                style={{
                    position: 'absolute',
                    top: '20px',
                    right: '10px',
                    fontSize: '24px',
                    cursor: 'pointer',
                    color: '#ffffff',
                    zIndex: 1000,
                }}
                onClick={onClose}
            />
            <div style={{ position: 'relative', zIndex: 1 }}>
                <SearchGPTChatPlugin
                    chatHostApiUrl={chatHostApiUrl}
                    userInfo={userInfo}
                    entityContext={productName}
                    catalogChannel={catalogChannel}
                    session={session || ''}
                    appName={catalogAppName}
                />
            </div>
        </Drawer>
    );
};

export default ChatHCPDrawer;
