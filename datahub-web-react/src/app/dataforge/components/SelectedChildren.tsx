import React from 'react';
import { GroupPreviewAsString } from './GroupPreviewAsString';
import { UserPreviewAsString } from "./UserPreviewAsString";

type ChildernProps = {
    allresults: any;
};
export const SelectedChildren = ({ allresults }: ChildernProps): JSX.Element => {
    return (
        allresults?.map((record,index) => {
        return(
            <>{
                record.includes('corpGroup') ? (<li>{index + 1}. <GroupPreviewAsString group={record} /></li>) : (<li>{index + 1}. <UserPreviewAsString user={record} /></li>)
            }
            </>
        );
        })
    )
}