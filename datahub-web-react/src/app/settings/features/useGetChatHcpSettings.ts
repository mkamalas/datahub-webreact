import { useEffect, useState, useCallback } from 'react';
import { message } from 'antd';
import {
    useGetChatHcpSettingsQuery,
    useUpdateChatHcpSettingsMutation,
} from '../../../graphql/app.generated';

export const useGetChatHcpSettings = () => {
    const { data, refetch, loading, error } = useGetChatHcpSettingsQuery();
    return {
        data,
        refetch,
        loading,
        error,
    };
};
//Planned for a future release
export const useUpdateChatHcpSettings = () => {
    const [updateChatHcpSettings] = useUpdateChatHcpSettingsMutation();
    const { refetch } = useGetChatHcpSettingsQuery();

    const updateChatHcp = async (chatHCPNativeUIEnabled: boolean, chatHcpHost: string, lastConversationTimeFrame: number) => {
        try {
            await updateChatHcpSettings({
                variables: {
                    input: {
                        enableNativeChatHCPUI: chatHCPNativeUIEnabled,
                        chatHcpHost,
                        lastConversationTimeFrame,
                    },
                },
            });
            refetch();
            message.success('Successfully updated Chat HCP settings');
        } catch (e) {
            message.error('Failed to update Chat HCP settings');
            refetch();
        }
    };

    return { updateChatHcp };
};