import ImageKit from '@imagekit/nodejs';
import fs from "fs";

async function uploadOnImageKit(localFilePath) {

    const client = new ImageKit({
        privateKey: process.env.IMAGEKIT_PRIVATE_KEY
    });

    try {
        if (!localFilePath) {
            return null
        }

        const response = await client.files.upload({
            file: fs.createReadStream(localFilePath),
            fileName: "file_" + Date.now(),
            folder: "VideoTube"
        });

        // console.log(`imageKit: ${localFilePath}`);
        

        fs.unlinkSync(localFilePath)

        return response
    } catch (error) {
        fs.unlinkSync(localFilePath)
        return null
    }
}

export { uploadOnImageKit }