import { Button, Form, Modal, Typography, Input } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';

import { ANTD_GRAY } from '@app/entity/shared/constants';
import { Editor } from '@app/entity/shared/tabs/Documentation/components/editor/Editor';

const FormLabel = styled(Typography.Text)`
    font-size: 10px;
    font-weight: bold;
`;

const StyledEditor = styled(Editor)`
    border: 1px solid ${ANTD_GRAY[4.5]};
`;

const StyledViewer = styled(Editor)`
    .remirror-editor.ProseMirror {
        padding: 0;
    }
`;

const OriginalDocumentation = styled(Form.Item)`
    margin-bottom: 0;
`;

type Props = {
    title: string;
    description?: string | undefined;
    original?: string | undefined;
    propagatedDescription?: string | undefined;
    onClose: () => void;
    onSubmit: (description: string) => void;
    isAddDesc?: boolean;
    useTextEditor?: boolean | undefined;
    isAISuggested?: boolean; // Optum customized line
};

export default function UpdateDescriptionModal({
    title,
    description,
    original,
    propagatedDescription,
    onClose,
    onSubmit,
    isAddDesc,
    useTextEditor = false,
    isAISuggested = false, // Optum customized line
}: Props) {
    const [updatedDesc, setDesc] = useState(description || original || '');

    const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (
            event.key === 'ArrowDown' ||
            event.key === 'ArrowUp' ||
            event.key === 'ArrowRight' ||
            event.key === 'ArrowLeft'
        ) {
            event.stopPropagation();
        }
    };

    return (
        <Modal
            title={title}
            open
            width={900}
            onCancel={onClose}
            okText={isAddDesc ? 'Submit' : 'Update'}
            footer={
                <>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button
                        onClick={() => onSubmit(updatedDesc)}
                        disabled={updatedDesc === description && isAISuggested === false} // Optum customized line
                        data-testid="description-modal-update-button"
                    >
                        {description ? 'Update' : 'Add'}
                    </Button>
                </>
            }
        >
            {!useTextEditor && (
                <Form layout="vertical">
                    <Form.Item>
                        <StyledEditor
                            content={updatedDesc}
                            onChange={setDesc}
                            dataTestId="description-editor"
                            onKeyDown={handleEditorKeyDown}
                        />
                    </Form.Item>
                    {!isAddDesc && description && original && (
                    <OriginalDocumentation label={<FormLabel>Original:</FormLabel>}>
                            <StyledViewer content={original || ''} readOnly />
                    </OriginalDocumentation>
                )}
                {!isAddDesc && description && propagatedDescription && (
                    <OriginalDocumentation label={<FormLabel>Propagated:</FormLabel>}>
                        <StyledViewer content={propagatedDescription || ''} readOnly />
                    </OriginalDocumentation>
                    )}
                </Form>
            )}
            
            {useTextEditor && (
                <Form layout="vertical">
                    {!original && (
                        <Form.Item name="textDesc" wrapperCol={{ span: 20 }} initialValue={updatedDesc || ''}>
                            <Input
                                style={{ width: '100%' }}
                                placeholder="Enter business label for field"
                                onChange={(v) => setDesc(v.target.value || '')}
                                value={updatedDesc || ''}
                            />
                        </Form.Item>
                    )}
                    
                    {!isAddDesc && description && original && (
                        <Form.Item label={<FormLabel>Original:</FormLabel>}>{original}</Form.Item>
                    )}
                </Form>
            )}
        </Modal>
    );
}
