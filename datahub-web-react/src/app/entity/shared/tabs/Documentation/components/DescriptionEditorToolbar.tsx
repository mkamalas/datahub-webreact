import { CheckOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import React from 'react';

import TabToolbar from '@app/entity/shared/components/styled/TabToolbar';

type DescriptionEditorToolbarProps = {
    disableSave: boolean;
    onClose: () => void;
    onSave: () => void;
    isAISuggestedDesc?: boolean; // Optum customized line
};

export const DescriptionEditorToolbar = ({ disableSave, onClose, onSave, isAISuggestedDesc }: DescriptionEditorToolbarProps) => { // Optum customized line
    return (
        <TabToolbar>
            <Button type="text" onClick={onClose}>
                Back
            </Button>
            <Button data-testid="description-editor-save-button" onClick={onSave} disabled={!isAISuggestedDesc && disableSave}> {/* Optum customized line */}
                <CheckOutlined /> Save
            </Button>
        </TabToolbar>
    );
};
