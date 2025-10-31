import { Button, Form, Modal, message } from 'antd';
import React, { useEffect, useState } from 'react';

import CreatePostForm from '@app/settings/posts/CreatePostForm';
import { PostEntry } from '@app/settings/posts/PostsListColumns';
import {
    CREATE_POST_BUTTON_ID,
    DESCRIPTION_FIELD_NAME,
    LINK_FIELD_NAME,
    LOCATION_FIELD_NAME,
    TITLE_FIELD_NAME,
    TYPE_FIELD_NAME,
} from '@app/settings/posts/constants';
import handleGraphQLError from '@app/shared/handleGraphQLError';
import { useEnterKeyListener } from '@app/shared/useEnterKeyListener';

import { useCreatePostMutation, useUpdatePostMutation } from '@graphql/mutations.generated';
import { MediaType, PostContentType, PostType } from '@types';
import { NewStyledButton } from '@app/shared/styleUtils';

type Props = {
    editData: PostEntry;
    onClose: () => void;
    onCreate: (
        contentType: string,
        title: string,
        description: string | undefined,
        link: string | undefined,
        location: string | undefined,
    ) => void;
    onEdit: () => void;
};

export default function CreatePostModal({ onClose, onCreate, editData, onEdit }: Props) {
    const [createPostMutation] = useCreatePostMutation();
    const [updatePostMutation] = useUpdatePostMutation();
    const [createButtonEnabled, setCreateButtonEnabled] = useState(false);
    const [form] = Form.useForm();

    useEffect(() => {
        if (editData) {
            form.setFieldsValue({
                description: editData.description,
                title: editData.title,
                link: editData.link,
                location: editData.imageUrl,
                type: editData.contentType,
            });
        }
    }, [editData, form]);

    const onCreatePost = () => {
        const contentTypeValue = form.getFieldValue(TYPE_FIELD_NAME) ?? PostContentType.Text;
        const mediaValue =
            form.getFieldValue(TYPE_FIELD_NAME) && form.getFieldValue(LOCATION_FIELD_NAME)
                ? {
                      type: MediaType.Image,
                      location: form.getFieldValue(LOCATION_FIELD_NAME) ?? null,
                  }
                : null;
        createPostMutation({
            variables: {
                input: {
                    postType: PostType.HomePageAnnouncement,
                    content: {
                        contentType: contentTypeValue,
                        title: form.getFieldValue(TITLE_FIELD_NAME),
                        description: form.getFieldValue(DESCRIPTION_FIELD_NAME) ?? null,
                        link: form.getFieldValue(LINK_FIELD_NAME) ?? null,
                        media: mediaValue,
                    },
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({
                        content: `Created Post!`,
                        duration: 3,
                    });
                    onCreate(
                        form.getFieldValue(TYPE_FIELD_NAME) ?? PostContentType.Text,
                        form.getFieldValue(TITLE_FIELD_NAME),
                        form.getFieldValue(DESCRIPTION_FIELD_NAME),
                        form.getFieldValue(LINK_FIELD_NAME),
                        form.getFieldValue(LOCATION_FIELD_NAME),
                    );
                    form.resetFields();
                }
            })
            .catch((error) => {
                handleGraphQLError({
                    error,
                    defaultMessage: 'Failed to create Post! An unexpected error occurred',
                    permissionMessage: 'Unauthorized to create Post. Please contact your DataHub administrator.',
                });
            });
        onClose();
    };

    const onUpdatePost = () => {
        const contentTypeValue = form.getFieldValue(TYPE_FIELD_NAME) ?? PostContentType.Text;
        const mediaValue =
            form.getFieldValue(TYPE_FIELD_NAME) && form.getFieldValue(LOCATION_FIELD_NAME)
                ? {
                      type: MediaType.Image,
                      location: form.getFieldValue(LOCATION_FIELD_NAME) ?? null,
                  }
                : null;
        updatePostMutation({
            variables: {
                input: {
                    urn: editData?.urn,
                    postType: PostType.HomePageAnnouncement,
                    content: {
                        contentType: contentTypeValue,
                        title: form.getFieldValue(TITLE_FIELD_NAME),
                        description: form.getFieldValue(DESCRIPTION_FIELD_NAME) ?? null,
                        link: form.getFieldValue(LINK_FIELD_NAME) ?? null,
                        media: mediaValue,
                    },
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({
                        content: `Updated Post!`,
                        duration: 3,
                    });
                    onEdit();
                    form.resetFields();
                }
            })
            .catch((e) => {
                message.destroy();
                message.error({ content: 'Failed to update Post! An unknown error occured.', duration: 3 });
                console.error('Failed to update Post:', e.message);
            });
        onClose();
    };

    // Handle the Enter press
    useEnterKeyListener({
        querySelectorToExecuteClick: '#createPostButton',
    });

    const onCloseModal = () => {
        form.resetFields();
        onClose();
    };

    const titleText = editData ? 'Edit Post' : 'Create new Post';

    return (
        <Modal
            title={titleText}
            open
            onCancel={onCloseModal}
            style={{ fontFamily: "Enterprise Sans VF" }}
            footer={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    <NewStyledButton
                        isPrimary={false}
                        baseColor='#0066F5'
                        onClick={onCloseModal}
                        type="text"
                        id='create-post-cancel-button'
                    >
                        Cancel
                    </NewStyledButton>
                    <NewStyledButton isPrimary baseColor='#0066F5'
                        id={CREATE_POST_BUTTON_ID}
                        data-testid={!editData ? 'create-post-button' : 'update-post-button'}
                        onClick={!editData ? onCreatePost : onUpdatePost}
                        disabled={!createButtonEnabled}
                    >
                        {!editData ? 'Create' : 'Update'}
                    </NewStyledButton>
                </div>
            }
        >
            <CreatePostForm
                setCreateButtonEnabled={setCreateButtonEnabled}
                form={form}
                contentType={editData?.contentType as PostContentType}
            />
        </Modal>
    );
}
